/**
 * POST /api/experiments/merge — seamlessly merge anonymous localStorage
 * sealed Vessel Experiments into an authenticated user's persisted Lab Book.
 * Never debits ESMS on historical merge.
 */

import { NextResponse, type NextRequest } from "next/server";
import { MergeExperimentsRequestParser } from "@/lib/api/parsers/vesselExperimentWireParser";
import { getDatabaseUserFromRequest } from "@/lib/auth/validateRequest";
import { rateLimit } from "@/lib/rateLimit";
import { mergeAnonymousExperiments } from "@/services/vesselExperimentStore";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const user = await getDatabaseUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 });
  }

  const rl = await rateLimit(request, {
    window: 60_000,
    max: 10,
    bucket: "vessel-experiments-merge",
    identifier: user.id,
  });
  if (!rl.allowed && rl.response) return rl.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = MergeExperimentsRequestParser.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: parsed.error }, { status: 400 });
  }

  const result = await mergeAnonymousExperiments(user.id, parsed.data.experiments);
  return NextResponse.json({
    success: true,
    mergedCount: result.mergedCount,
    experiments: result.experiments,
  });
}
