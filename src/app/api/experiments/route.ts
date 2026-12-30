/**
 * GET /api/experiments — list authenticated user's persisted Vessel Experiments
 * POST /api/experiments — persist/upsert a sealed Vessel Experiment (with optional ESMS catalyst debit)
 */

import { NextResponse, type NextRequest } from "next/server";
import { UpsertExperimentRequestParser } from "@/lib/api/parsers/vesselExperimentWireParser";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import { rateLimit } from "@/lib/rateLimit";
import { listUserExperiments, upsertUserExperiment } from "@/services/vesselExperimentStore";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const user = await getDatabaseUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 });
  }
  const experiments = await listUserExperiments(user.id);
  return NextResponse.json({ success: true, experiments });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const user = await getDatabaseUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 });
  }

  const rl = await rateLimit(request, {
    window: 60_000,
    max: 30,
    bucket: "vessel-experiments-write",
    identifier: user.id,
  });
  if (!rl.allowed && rl.response) return rl.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = UpsertExperimentRequestParser.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: parsed.error }, { status: 400 });
  }

  const result = await upsertUserExperiment({
    userId: user.id,
    experiment: parsed.data.experiment,
    spendEsmsCatalyst: parsed.data.spendEsmsCatalyst === true,
    ...(parsed.data.isPublic !== undefined ? { isPublic: parsed.data.isPublic } : {}),
  });

  if (!result.ok) {
    return NextResponse.json(
      { success: false, reason: result.reason, message: result.message },
      { status: result.status },
    );
  }

  return NextResponse.json(
    {
      success: true,
      experiment: result.experiment,
      ...(result.economy ? { economy: result.economy } : {}),
    },
    { status: result.created ? 201 : 200 },
  );
}
