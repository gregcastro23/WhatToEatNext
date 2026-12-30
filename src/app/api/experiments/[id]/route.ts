/**
 * GET /api/experiments/[id] — fetch experiment by id or shareSlug (owner or public)
 * PATCH /api/experiments/[id] — owner-only update (+ server-verified completion reward)
 * DELETE /api/experiments/[id] — owner-only delete
 */

import { NextResponse, type NextRequest } from "next/server";
import { UpdateExperimentRequestParser } from "@/lib/api/parsers/vesselExperimentWireParser";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import { rateLimit } from "@/lib/rateLimit";
import {
  deleteUserExperiment,
  getExperimentByIdOrSlug,
  updateUserExperiment,
} from "@/services/vesselExperimentStore";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RouteContext {
  readonly params: Promise<{ readonly id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const { id } = await context.params;
  const user = await getDatabaseUserFromRequest(request);
  const experiment = await getExperimentByIdOrSlug(id, user?.id ?? null);
  if (!experiment) {
    return NextResponse.json({ success: false, message: "Experiment not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true, experiment });
}

export async function PATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const user = await getDatabaseUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 });
  }

  const rl = await rateLimit(request, {
    window: 60_000,
    max: 60,
    bucket: "vessel-experiments-patch",
    identifier: user.id,
  });
  if (!rl.allowed && rl.response) return rl.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = UpdateExperimentRequestParser.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: parsed.error }, { status: 400 });
  }

  const { id } = await context.params;
  const result = await updateUserExperiment({ userId: user.id, id, patch: parsed.data });
  if (!result.ok) {
    return NextResponse.json({ success: false, message: result.message }, { status: result.status });
  }

  return NextResponse.json({
    success: true,
    experiment: result.experiment,
    ...(result.economy ? { economy: result.economy } : {}),
  });
}

export async function DELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  const user = await getDatabaseUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 });
  }

  const rl = await rateLimit(request, {
    window: 60_000,
    max: 30,
    bucket: "vessel-experiments-delete",
    identifier: user.id,
  });
  if (!rl.allowed && rl.response) return rl.response;

  const { id } = await context.params;
  const deleted = await deleteUserExperiment(user.id, id);
  if (!deleted) {
    return NextResponse.json({ success: false, message: "Experiment not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true, deletedId: id });
}
