/**
 * Onboarding API Route
 * POST /api/onboarding — Save birth data, compute natal chart, mark onboarding complete
 *
 * Accepts: { email?, name?, birthData: BirthData }
 * Returns: { success, profile, natalChart }
 *
 * @file src/app/api/onboarding/route.ts
 */

import { NextResponse, type NextRequest } from "next/server";
import { pushProfileChartToAgents } from "@/lib/agents/pushProfileChartToAgents";
import { computeAndBuildNatalChart } from "@/lib/astrology/computeAndBuildNatalChart";
import { auth } from "@/lib/auth/auth";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import { runAfterResponse } from "@/lib/hooks/runAfterResponse";
import { _logger } from "@/lib/logger";
import { withObservability } from "@/lib/observability/withObservability";
import { OnboardingRequestSchema, SkipOnboardingRequestSchema } from "@/lib/validation/apiSchemas";
import { reportQuestEventBestEffort } from "@/services/questEventReporter";
import { userDatabase } from "@/services/userDatabaseService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const POST = withObservability(
  { routeName: "/api/onboarding" },
  async (request: NextRequest) => {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON in request body" },
        { status: 400 },
      );
    }

    const parsedBody = OnboardingRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      return NextResponse.json(
        { success: false, message: "Validation error", details: parsedBody.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { name, birthData } = parsedBody.data;

    // Resolve user from session or fallback
    const user = await getDatabaseUserFromRequest(request);

    if (!user) {
      // Distinguish "not logged in" (401) from "logged in but DB unavailable" (503).
      // getDatabaseUserFromRequest already attempted JIT creation; if it still returned
      // null, check whether a valid NextAuth session exists so the client knows whether
      // to prompt re-login or to retry after a moment.
      let hasValidSession = false;
      try {
        const session = await auth();
        hasValidSession = !!(session?.user?.email);
      } catch {
        // auth() failed — treat as unauthenticated
      }

      if (hasValidSession) {
        _logger.warn("[POST /api/onboarding] Session valid but DB lookup failed — returning 503 for client retry");
        return NextResponse.json(
          { success: false, message: "Service temporarily unavailable. Please try again in a moment." },
          { status: 503 },
        );
      }

      _logger.warn("[POST /api/onboarding] User not found or not authenticated");
      return NextResponse.json(
        { success: false, message: "User not found. Please sign in first." },
        { status: 401 },
      );
    }

    const userId = user.id;

    // Compute natal chart from birth data using the resolved birthplace instant
    const computedChart = await computeAndBuildNatalChart({
      dateTime: birthData.dateTime,
      latitude: birthData.latitude,
      longitude: birthData.longitude,
      ...(birthData.timezone ? { timezone: birthData.timezone } : {}),
      ...(birthData.location ? { location: birthData.location } : {}),
    });

    if (!computedChart.ok) {
      return NextResponse.json(
        { success: false, message: computedChart.message },
        { status: computedChart.status },
      );
    }

    const { natalChart } = computedChart;

    // Persist birth data, natal chart, and onboarding status
    const profileUpdates = {
      birthData: natalChart.birthData,
      natalChart,
      onboardingComplete: true, // stored as onboarding_completed in DB
      ...(name ? { name } : {}),
    };

    const updatedUser = await userDatabase.updateUserProfile(userId, profileUpdates, user.email);
    await reportQuestEventBestEffort(userId, "complete_onboarding");

    const resolvedNameForSync = updatedUser?.profile.name ?? name;
    runAfterResponse("onboarding.pushProfileChartToAgents", () =>
      pushProfileChartToAgents({
        userId,
        email: updatedUser?.email ?? user.email,
        ...(resolvedNameForSync ? { name: resolvedNameForSync } : {}),
        birthData: natalChart.birthData,
      }),
    );

    // Send admin notification about completed onboarding
    // This provides the admin team with the user's dominant element
    try {
      const emailService = (await import("@/services/emailService")).default;
      emailService.ensureInitialized();
      if (emailService.isConfigured()) {
        const userName = name ?? user.profile.name ?? user.email;
        const { email } = user;
        const { dominantElement } = natalChart;
        runAfterResponse("onboarding.adminNotification", () =>
          emailService.sendAdminNotificationEmail(email, userName, dominantElement),
        );
      }
    } catch (err) {
      _logger.error("[POST /api/onboarding] Failed to send admin notification:", err);
    }

    const response = NextResponse.json({
      success: true,
      user: {
        id: updatedUser?.id ?? userId,
        email: updatedUser?.email ?? user.email,
        name: updatedUser?.profile.name ?? name ?? "",
      },
      profile: updatedUser?.profile ?? null,
      natalChart,
    });

    // Set server-side cookie so the middleware authorized() callback can skip
    // the /onboarding redirect on the very next navigation (before the JWT is
    // refreshed). The client also sets this cookie client-side as a fallback.
    response.cookies.set("onboarding_completed", "1", {
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      httpOnly: false,
    });

    return response;
  } catch (error) {
    _logger.error("[POST /api/onboarding] Onboarding error", error);
    return NextResponse.json(
      { success: false, message: "Onboarding failed. Please try again." },
      { status: 500 },
    );
  }
});

/** PATCH /api/onboarding — Skip natal data, mark onboarding complete */
export const PATCH = withObservability(
  { routeName: "/api/onboarding" },
  async (request: NextRequest) => {
    try {
      let rawBody: unknown;
      try {
        rawBody = await request.json();
      } catch {
        return NextResponse.json(
          { success: false, message: "Invalid JSON in request body" },
          { status: 400 },
        );
      }

      const parseResult = SkipOnboardingRequestSchema.safeParse(rawBody);
      if (!parseResult.success) {
        return NextResponse.json(
          { success: false, message: "Only skipNatal=true is accepted by this endpoint" },
          { status: 400 },
        );
      }

      const user = await getDatabaseUserFromRequest(request);

      if (!user) {
        let hasValidSession = false;
        try {
          const session = await auth();
          hasValidSession = !!(session?.user?.email);
        } catch {
          // auth() failed — treat as unauthenticated
        }

        if (hasValidSession) {
          return NextResponse.json(
            { success: false, message: "Service temporarily unavailable. Please try again in a moment." },
            { status: 503 },
          );
        }

        return NextResponse.json(
          { success: false, message: "User not found. Please sign in first." },
          { status: 401 },
        );
      }

      await userDatabase.updateUserProfile(user.id, { onboardingComplete: true }, user.email);
      await reportQuestEventBestEffort(user.id, "complete_onboarding");

      const response = NextResponse.json({ success: true });

      response.cookies.set("onboarding_completed", "1", {
        path: "/",
        maxAge: 30 * 24 * 60 * 60,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        httpOnly: false,
      });

      return response;
    } catch (error) {
      _logger.error("[PATCH /api/onboarding] Skip onboarding error", error);
      return NextResponse.json(
        { success: false, message: "Failed to skip onboarding. Please try again." },
        { status: 500 },
      );
    }
  },
);

/** GET /api/onboarding — Check onboarding status */
export const GET = withObservability(
  { routeName: "/api/onboarding" },
  async (request: NextRequest) => {
    try {
      const user = await getDatabaseUserFromRequest(request);

      if (!user) {
        _logger.warn("[GET /api/onboarding] User not found or not authenticated");
        return NextResponse.json(
          { success: false, message: "Authentication required" },
          { status: 401 },
        );
      }

      return NextResponse.json({
        success: true,
        onboardingComplete: user.profile.onboardingComplete ?? false,
        hasNatalChart: !!user.profile.natalChart,
        hasBirthData: !!user.profile.birthData,
      });
    } catch (error) {
      _logger.error("[GET /api/onboarding] Failed to check status", error);
      return NextResponse.json(
        { success: false, message: "Failed to check onboarding status" },
        { status: 500 },
      );
    }
  },
);
