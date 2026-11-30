import { NextResponse, type NextRequest } from "next/server";
import {
  computeSynastryOverlay,
  type NatalChartInput,
  type NatalPlanetInput,
} from "@/lib/mcp/synastryTools";
import { authorizeProfileChartAccess } from "@/lib/users/authorizeProfileChartAccess";
import {
  SynastryRequestSchema,
  type ParsedSynastryRequest,
} from "@/lib/validation/apiSchemas";
import { createLogger } from "@/utils/logger";

const _logger = createLogger("users-synastry-api");

export const dynamic = "force-dynamic";

type ViewerNatalInput = ParsedSynastryRequest["viewer"]["natalChart"];
type RawPlanet = NatalPlanetInput | NonNullable<ViewerNatalInput["planets"][string]>;

function toNatalPlanet(p: RawPlanet): NatalPlanetInput {
  return {
    sign: p.sign,
    degree: p.degree,
    ...(typeof p.retrograde === "boolean" ? { retrograde: p.retrograde } : {}),
    ...(typeof p.house === "number" ? { house: p.house } : {}),
  };
}

function toNatalChartInput(chart: ViewerNatalInput | NatalChartInput): NatalChartInput {
  const planets: Record<string, NatalPlanetInput> = {};
  for (const [key, planet] of Object.entries(chart.planets)) {
    planets[key] = toNatalPlanet(planet);
  }
  const result: NatalChartInput = { planets };
  if (typeof chart.ascendant === "number") {
    result.ascendant = chart.ascendant;
  } else if (chart.ascendant) {
    result.ascendant = toNatalPlanet(chart.ascendant);
  }
  if (typeof chart.midheaven === "number") {
    result.midheaven = chart.midheaven;
  } else if (chart.midheaven) {
    result.midheaven = toNatalPlanet(chart.midheaven);
  }
  return result;
}

function parseJsonField<T>(value: unknown, fallback: T): T {
  if (!value) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
): Promise<NextResponse> {
  const { userId } = await params;
  if (!userId) {
    return NextResponse.json(
      { success: false, message: "userId required" },
      { status: 400 },
    );
  }

  try {
    const access = await authorizeProfileChartAccess(req, userId, "Agent profile not found");
    if (!access.ok) return access.response;
    const { row } = access;

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON" },
        { status: 400 },
      );
    }

    const parsed = SynastryRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Viewer's natal chart details required in request body" },
        { status: 400 },
      );
    }

    const { viewer } = parsed.data;

    const rawNatal = parseJsonField<NatalChartInput | null>(row.natal_chart, null);

    if (!rawNatal?.planets) {
      return NextResponse.json(
        { success: false, message: "Agent natal chart data missing or incomplete" },
        { status: 400 },
      );
    }

    // Call the in-process MCP tool handler
    const mcpRes = await computeSynastryOverlay({
      agentA: {
        id: viewer.id ?? "viewer",
        natalChart: toNatalChartInput(viewer.natalChart),
      },
      agentB: {
        id: row.user_id,
        natalChart: toNatalChartInput(rawNatal),
      },
    });

    if (!mcpRes.ok) {
      return NextResponse.json(
        { success: false, message: mcpRes.errorMessage ?? "Failed to calculate synastry overlay" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      data: mcpRes.data,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    _logger.error(`[POST /api/users/:userId/synastry] error:`, error);
    return NextResponse.json(
      { success: false, message: `Failed to compute synastry: ${message}` },
      { status: 500 },
    );
  }
}
