/**
 * GET /api/cuisines/signatures
 *
 * Returns the 4-element signature of each public cuisine plus a calibrated
 * `match` score (`overallScore / 100`) from the unified v2 cuisine engine.
 */

import { NextResponse } from "next/server";
import { getCuisineOverhaulRecommendations } from "@/lib/cuisines/cuisineRecommendationService";
import type { ScoredCuisineWire } from "@/lib/cuisines/types";
import { _logger } from "@/lib/logger";
import { rateLimit } from "@/lib/rateLimit";
import {
  CuisineSignaturesResponseSchema,
  type CuisineSignature,
} from "@/lib/schemas/dashboard";

export const revalidate = 300;

function toSignatureRow(c: ScoredCuisineWire): CuisineSignature {
  const match = Math.max(0, Math.min(1, Number((c.overallScore / 100).toFixed(4))));
  const signature: [number, number, number, number] = [
    Number(c.elementalSignature.Fire.toFixed(4)),
    Number(c.elementalSignature.Water.toFixed(4)),
    Number(c.elementalSignature.Earth.toFixed(4)),
    Number(c.elementalSignature.Air.toFixed(4)),
  ];
  return {
    id: c.id,
    name: c.cuisine,
    region: c.region,
    match,
    signature,
  };
}

export async function GET(request: Request): Promise<NextResponse> {
  const rl = await rateLimit(request, {
    window: 60_000,
    max: 60,
    bucket: "cuisines-signatures",
  });
  if (!rl.allowed) {
    return (
      rl.response ??
      NextResponse.json({ error: "Too many requests" }, { status: 429 })
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const result = await getCuisineOverhaulRecommendations(searchParams);
    const rows = result.scoredCuisines.map(toSignatureRow);
    const body = CuisineSignaturesResponseSchema.parse({
      total: rows.length,
      cuisines: rows,
    });

    return NextResponse.json(body, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
      },
    });
  } catch (error) {
    _logger.error("[cuisines/signatures] Error:", error);
    return NextResponse.json(
      { error: "Failed to load cuisine signatures" },
      { status: 500 },
    );
  }
}
