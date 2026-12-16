/**
 * @jest-environment jsdom
 *
 * Unit & UI integration tests for the Butcher Shop upgrade:
 *  - Catalogue-wide cut context, biophysical distance, quadrant classification,
 *    signed deltas, and multi-axis sorting/filtering (`cutAtlas` & `cutAtlasSort`)
 *  - Extended difference comparison & 1-click pair pinning
 *  - 2D SVG direct cut clicking, zoom/focus controls, and live hover-delta HUD
 *  - 3D camera zoom scaling in `stepStageCamera`
 *  - Three-lens Cut Explorer (Primals Δ mode, Biophysical Matrix zoom & click,
 *    and Modern-Web-Guidance Sortable 52-Cut Atlas)
 *  - Yield & Costing cross-cut sortable yield comparison & two-way carcass jump
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import * as THREE from "three";
import { ButcherLabApp } from "@/app/(alchm)/kitchen-lab/butcher/_lab/ButcherLabApp";
import {
  computeMatrixLabelBox,
  layoutMatrixNodes,
  MATRIX_PLOT,
} from "@/app/(alchm)/kitchen-lab/butcher/_lab/matrixLayout";
import { stepStageCamera, type StageMutableRefs } from "@/app/(alchm)/kitchen-lab/butcher/_lab/stageLoop";
import { BUTCHER_CUTS, getCutById } from "@/data/butcher/cutsCatalogue";
import { pinCutPair } from "@/lib/butcher/science/comparePins";
import {
  biophysicalDistance,
  buildCutContext,
  computeCutDelta,
  CUT_ATLAS,
  getAtlasEntry,
} from "@/lib/butcher/science/cutAtlas";
import { filterCutAtlas, sortCutAtlas } from "@/lib/butcher/science/cutAtlasSort";
import { buildExtendedCutComparison } from "@/lib/butcher/science/cutComparison";
import { BUTCHER_CAMERA_FRAMINGS } from "@/lib/butcher/stage/cameraFramings";

jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

jest.mock("next/dynamic", () => (loader: () => unknown): unknown => {
  const LAZY_MODULES: Readonly<Record<string, string>> = {
    ButcherStageCanvas: "ButcherStageCanvas",
    ButchersBlockPanel: "ButchersBlockPanel",
    YieldPlanningPanel: "YieldPlanningPanel",
    ThermalGrainPanel: "ThermalGrainPanel",
    ButcherElementsPanel: "ButcherElementsPanel",
    ButcherSourcesPanel: "ButcherSourcesPanel",
    BoneLandmarkNotes: "BoneLandmarkNotes",
    FabricationWalkthroughTop: "FabricationWalkthrough",
    FabricationWalkthroughSection: "FabricationWalkthrough",
    ComparisonTable: "CutComparisonTable",
    CutBiophysicalMap: "CutBiophysicalMap",
    CutSortableTable: "CutSortableTable",
  };
  const name = /\.then\(\(?(\w+)\)?\s*=>\s*\1\.(\w+)\)/.exec(String(loader))?.[2] ?? "";
  const file = LAZY_MODULES[name];
  if (file === undefined) throw new Error(`next/dynamic mock: unmapped loader ${String(loader)}`);
  return jest.requireActual<Record<string, unknown>>(`@/app/(alchm)/kitchen-lab/butcher/_lab/${file}`)[name];
});

function requireCut(cutId: string): NonNullable<ReturnType<typeof getCutById>> {
  const cut = getCutById(cutId);
  if (!cut) throw new Error(`The catalogue has no cut "${cutId}"`);
  return cut;
}

describe("cutAtlas, cutAtlasSort & extended cutComparison", () => {
  it("indexes all 52 cuts with unique 1..52 ranks, symmetric distance, and valid context neighbors", () => {
    expect(CUT_ATLAS).toHaveLength(BUTCHER_CUTS.length);
    const n = CUT_ATLAS.length;
    const expectedRanks = Array.from({ length: n }, (_, i) => i + 1);
    expect([...CUT_ATLAS.map((e) => e.fatRank)].sort((a, b) => a - b)).toEqual(expectedRanks);
    expect([...CUT_ATLAS.map((e) => e.collagenRank)].sort((a, b) => a - b)).toEqual(expectedRanks);
    expect([...CUT_ATLAS.map((e) => e.yieldRank)].sort((a, b) => a - b)).toEqual(expectedRanks);

    const ribeye = getAtlasEntry("ribeye");
    const shortRibs = getAtlasEntry("short-ribs");
    expect(biophysicalDistance(ribeye, ribeye)).toBe(0);
    expect(biophysicalDistance(ribeye, shortRibs)).toBeCloseTo(biophysicalDistance(shortRibs, ribeye), 8);
    expect(biophysicalDistance(ribeye, shortRibs)).toBeGreaterThan(0.2);

    const delta = computeCutDelta(shortRibs, ribeye);
    expect(delta.isSelf).toBe(false);
    expect(delta.collagenDeltaG).toBeCloseTo(shortRibs.collagenG - ribeye.collagenG, 2);
    expect(delta.yieldDeltaPct).toBeCloseTo(shortRibs.usableYieldPct - ribeye.usableYieldPct, 1);

    for (const cut of BUTCHER_CUTS) {
      const ctx = buildCutContext(cut);
      expect(ctx.primalSiblings.length).toBeGreaterThanOrEqual(1);
      expect(ctx.primalContrast).not.toBeNull();
      expect(ctx.crossSpeciesTwin).not.toBeNull();
      expect(ctx.crossSpeciesTwin?.entry.cut.speciesId).not.toBe(cut.speciesId);
    }
  });

  it("filters and sorts cuts deterministically across numeric, text, and similarity axes", () => {
    const beefBoneIn = filterCutAtlas(CUT_ATLAS, {
      scope: "species",
      speciesId: "beef",
      method: "all",
      bone: "bone-in",
      query: "",
    });
    expect(beefBoneIn.length).toBeGreaterThan(3);
    expect(beefBoneIn.every((e) => e.cut.speciesId === "beef" && e.hasBone)).toBe(true);

    const byYieldDesc = sortCutAtlas(CUT_ATLAS, "yield", "descending", "ribeye");
    const yields = byYieldDesc.map((entry) => entry.usableYieldPct);
    expect(yields).toEqual([...yields].sort((a, b) => b - a));

    const bySimilarity = sortCutAtlas(CUT_ATLAS, "similarity", "ascending", "ribeye");
    expect(bySimilarity[0]?.cut.id).toBe("ribeye");

    const ribeyeCut = requireCut("ribeye");
    const filetCut = requireCut("tenderloin-filet");
    const ext = buildExtendedCutComparison(ribeyeCut, filetCut);
    expect(ext.map((r) => r.id)).toContain("yield");
    expect(ext.find((row) => row.id === "fiber-length")).toMatchObject({
      label: "Modeled fiber length factor (×)",
      aVal: ribeyeCut.fiberLengthFactor,
      bVal: filetCut.fiberLengthFactor,
    });
    expect(pinCutPair("ribeye", "ny-strip")).toEqual(["ribeye", "ny-strip"]);
    expect(pinCutPair("ribeye", "ribeye")).toEqual(["ribeye"]);
  });

  it("scales 3D camera orbit radius inversely with zoomScaleRef", () => {
    const base = BUTCHER_CAMERA_FRAMINGS["whole-carcass"];
    const makeRefs = (zoom: number): StageMutableRefs => ({
      rigRef: { current: null },
      sceneRef: { current: null },
      cameraRef: { current: null },
      propsRef: {
        current: {
          speciesId: "beef",
          selectedCutId: "ribeye",
          hoveredCutId: null,
          targetCutId: null,
          explodeFactor: 0,
          colorMode: "anatomical",
          framing: "whole-carcass",
          showSlicePlane: false,
          showBoneLandmarks: false,
          sliceAngleDeg: 45,
          onSelectCut: jest.fn(),
          onHoverCut: jest.fn(),
          onSliceAngleChange: jest.fn(),
        },
      },
      pausedRef: { current: true },
      dragStateRef: { current: { active: false, startX: 0, startY: 0, lastX: 0, lastY: 0, movedPx: 0, slicingDrag: false } },
      camFromPos: { current: new THREE.Vector3(...base.pos) },
      camToPos: { current: new THREE.Vector3(...base.pos) },
      camCurrPos: { current: new THREE.Vector3(...base.pos) },
      camFromLook: { current: new THREE.Vector3(...base.lookAt) },
      camToLook: { current: new THREE.Vector3(...base.lookAt) },
      camCurrLook: { current: new THREE.Vector3(...base.lookAt) },
      camFromFov: { current: base.fov },
      camToFov: { current: base.fov },
      camTransElapsed: { current: 0.48 },
      orbitYawRef: { current: 0 },
      orbitPitchRef: { current: 0 },
      pointerXRef: { current: 0 },
      pointerYRef: { current: 0 },
      zoomScaleRef: { current: zoom },
    });

    const cam1 = new THREE.PerspectiveCamera(base.fov, 1.6, 0.1, 40);
    const cam2 = new THREE.PerspectiveCamera(base.fov, 1.6, 0.1, 40);
    stepStageCamera(cam1, makeRefs(1), 0.016);
    stepStageCamera(cam2, makeRefs(2), 0.016);
    expect(cam2.position.z).toBeCloseTo(cam1.position.z / 2, 3);
  });

  it("de-collides dense 52-cut clusters on the biophysical matrix and clamps edge callouts inside plot walls", () => {
    const layout = layoutMatrixNodes(CUT_ATLAS, 1);
    expect(layout.size).toBe(CUT_ATLAS.length);
    const nodes = [...layout.values()];

    for (const [i, a] of nodes.entries()) {
      expect(a.x).toBeGreaterThanOrEqual(MATRIX_PLOT.padL + a.r);
      expect(a.x).toBeLessThanOrEqual(MATRIX_PLOT.w - MATRIX_PLOT.padR - a.r);
      expect(a.y).toBeGreaterThanOrEqual(MATRIX_PLOT.padT + a.r);
      expect(a.y).toBeLessThanOrEqual(MATRIX_PLOT.h - MATRIX_PLOT.padB - a.r);
      for (const b of nodes.slice(i + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(5.5);
      }
    }
    // At least one dense cluster (e.g. shared salmon FDC fat/collagen neighborhood) uses a coordinate hairline
    expect(nodes.some((n) => n.displaced)).toBe(true);

    const leftEdgeBox = computeMatrixLabelBox(
      { id: "edge-l", trueX: 55, trueY: 28, x: 55, y: 28, r: 6, displaced: false },
      "Chicken Breast Suprême",
    );
    expect(leftEdgeBox.cx - leftEdgeBox.width / 2).toBeGreaterThanOrEqual(MATRIX_PLOT.padL);
    expect(leftEdgeBox.cy).toBeGreaterThan(28);
  });
});

describe("<ButcherLabApp /> context, zoom, click & sortable atlas UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/kitchen-lab/butcher");
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, recipes: [] }) });
  });

  it("supports direct SVG cut click, stage zoom/focus controls, and live hover-delta callouts", async () => {
    render(<ButcherLabApp />);
    const mapSvg = await screen.findByRole("img", { name: /beef anatomical primal/i });
    const initialViewBox = mapSvg.getAttribute("viewBox");
    expect(initialViewBox).toBe("0.0 0.0 640.0 320.0");

    // Hovering another cut displays live delta HUD on the stage
    const viewport = screen.getByTestId("bt-svg-viewport");
    const shortRibNode = viewport.querySelector('[data-svg-cut="short-ribs"] path');
    expect(shortRibNode).not.toBeNull();
    if (shortRibNode) {
      fireEvent.pointerMove(shortRibNode, { clientX: 100, clientY: 100 });
    }
    expect(screen.getByTestId("bt-stage-inspector")).toHaveAttribute("data-mode", "compare");
    expect(screen.getByTestId("bt-stage-inspector")).toHaveTextContent(/Δ total fat/i);
    // The active cut's readout stays underneath: it holds the height, so hovering never moves the page.
    expect(screen.getByTestId("bt-stage-inspector")).toHaveTextContent(/Focused Context/);

    // Direct pointer click on SVG cut shape selects the cut & updates URL
    const flatIronPath = viewport.querySelector('[data-svg-cut="flat-iron"] path');
    expect(flatIronPath).not.toBeNull();
    if (flatIronPath) {
      fireEvent.pointerDown(flatIronPath, { clientX: 120, clientY: 90 });
      fireEvent.pointerUp(flatIronPath, { clientX: 120, clientY: 90 });
    }
    expect(window.location.search).toContain("cut=flat-iron");

    // Zoom & Focus Cut controls update zoom readout and SVG viewBox
    fireEvent.click(screen.getByRole("button", { name: "Focus Cut" }));
    expect(screen.getByTestId("bt-stage-zoom-readout")).toHaveTextContent("1.8×");
    expect(mapSvg.getAttribute("viewBox")).not.toBe(initialViewBox);

    fireEvent.click(screen.getByRole("button", { name: "Zoom in stage" }));
    expect(screen.getByTestId("bt-stage-zoom-readout")).toHaveTextContent("2.2×");

    fireEvent.click(screen.getByRole("button", { name: "Reset View" }));
    expect(screen.getByTestId("bt-stage-zoom-readout")).toHaveTextContent("1×");
    expect(mapSvg.getAttribute("viewBox")).toBe(initialViewBox);
  });

  it("triggers 1-click contrast comparison and switches across Primals Δ, Biophysical Matrix, and Sortable Cut Atlas", async () => {
    render(<ButcherLabApp />);
    await waitFor(() => expect(screen.getByRole("region", { name: /cut anatomical and culinary context/i })).toBeInTheDocument());

    // 1-click Compare Δ from CutContextDeck opens the extended difference table
    const contextSection = screen.getByRole("region", { name: /cut anatomical and culinary context/i });
    const [firstCompareBtn] = within(contextSection).getAllByRole("button", { name: "Compare Δ" });
    expect(firstCompareBtn).toBeDefined();
    if (firstCompareBtn) fireEvent.click(firstCompareBtn);
    const compareTable = await screen.findByRole("table", { name: /comparison of ribeye steak and/i });
    expect(within(compareTable).getByRole("rowheader", { name: /usable yield/i })).toBeInTheDocument();

    // Primals Δ highlight mode
    const explorer = screen.getByRole("region", { name: /cut explorer and comparison atlas/i });
    fireEvent.click(within(explorer).getByRole("button", { name: /highlight Δ vs ribeye steak/i }));
    expect(within(explorer).getByText("Baseline")).toBeInTheDocument();

    // Switch to Biophysical Matrix, show all 52 cuts, zoom quadrant, and click a cross-species node
    fireEvent.click(within(explorer).getByRole("button", { name: "Biophysical Matrix" }));
    const matrix = await screen.findByTestId("bt-biophysical-map");
    fireEvent.click(within(matrix).getByRole("button", { name: /all 52 cuts/i }));
    expect(matrix).toHaveTextContent(/52 cuts plotted/);
    const speciesGroup = within(matrix).getByRole("group", { name: "Highlight species on matrix" });
    const beefLegendBtn = within(speciesGroup).getByRole("button", { name: "Beef" });
    fireEvent.click(beefLegendBtn);
    expect(beefLegendBtn).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(beefLegendBtn);
    expect(beefLegendBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(within(matrix).getByRole("button", { name: "Higher fat and collagen" }));
    expect(matrix).toHaveTextContent(/1.9×/);

    const porkBellyCircle = matrix.querySelector('[data-matrix-cut="pork-belly"] circle');
    expect(porkBellyCircle).not.toBeNull();
    if (porkBellyCircle) {
      fireEvent.pointerDown(porkBellyCircle, { clientX: 200, clientY: 140 });
      fireEvent.pointerUp(porkBellyCircle, { clientX: 200, clientY: 140 });
    }
    expect(window.location.search).toContain("species=pork");
    expect(window.location.search).toContain("cut=pork-belly");

    const picker = within(matrix).getByRole("combobox", { name: "Select a cut on the matrix" });
    const chart = within(matrix).getByRole("img", { name: "Total fat and collagen by cut" });
    const quadrantView = chart.getAttribute("viewBox");
    picker.focus();
    fireEvent.change(picker, { target: { value: "center-fillet" } });
    expect(picker).toHaveFocus();
    expect(picker).toHaveValue("center-fillet");
    expect(window.location.search).toContain("cut=center-fillet");
    expect(chart.getAttribute("viewBox")).not.toBe(quadrantView);

    // Switch to Sortable Cut Atlas, sort by Usable Yield, and select a cut
    fireEvent.click(within(explorer).getByRole("button", { name: "Sortable Cut Atlas" }));
    const atlas = await screen.findByTestId("bt-sortable-atlas");
    expect(within(atlas).getByRole("button", { name: "Match distance" }).closest("th")).toHaveAttribute("aria-sort", "ascending");
    const activeRow = within(atlas).getByRole("row", { name: /salmon center-cut fillet/i });
    expect(within(activeRow).getByRole("cell", { name: "0.00" })).toBeInTheDocument();
    expect(within(atlas).getByRole("columnheader", { name: "Method" })).toBeInTheDocument();
    const yieldSortBtn = within(atlas).getByRole("button", { name: "Usable Yield" });
    fireEvent.click(yieldSortBtn);
    expect(yieldSortBtn.closest("th")).toHaveAttribute("aria-sort", "descending");
    fireEvent.click(yieldSortBtn);
    expect(yieldSortBtn.closest("th")).toHaveAttribute("aria-sort", "ascending");

    fireEvent.change(within(atlas).getByPlaceholderText(/filter cuts/i), { target: { value: "tenderloin" } });
    const filetBtn = within(atlas).getByRole("button", { name: /tenderloin \/ filet mignon/i });
    fireEvent.click(filetBtn);
    expect(window.location.search).toContain("species=beef");
    expect(window.location.search).toContain("cut=tenderloin-filet");
  });

  it("compares and sorts yield across cuts in Yield & Costing and jumps back to 3D Carcass", async () => {
    window.history.replaceState(null, "", "/kitchen-lab/butcher?tab=yield");
    render(<ButcherLabApp />);

    const compareBoard = await screen.findByRole("region", { name: /yield comparison across cuts/i });
    const minBuyBtn = within(compareBoard).getByRole("button", { name: "Min Buy (Target)" });
    fireEvent.click(minBuyBtn);
    expect(minBuyBtn.closest("th")).toHaveAttribute("aria-sort", "ascending");

    // Apples-to-apples trim filter separates USDA lean-only cuts from lean+fat rows like Brisket Point (99%)
    expect(within(compareBoard).getByRole("button", { name: /brisket point/i })).toBeInTheDocument();
    const sameBasisBtn = within(compareBoard).getByRole("button", { name: /same basis \(usda · lean only\)/i });
    fireEvent.click(sameBasisBtn);
    expect(sameBasisBtn).toHaveAttribute("aria-pressed", "true");
    expect(within(compareBoard).queryByRole("button", { name: /brisket point/i })).not.toBeInTheDocument();
    expect(within(compareBoard).getByRole("button", { name: /porterhouse/i })).toBeInTheDocument();

    fireEvent.click(within(compareBoard).getByRole("button", { name: "All trim bases" }));

    // Click another cut in the yield table to load its batch
    fireEvent.click(within(compareBoard).getByRole("button", { name: /tenderloin \/ filet mignon/i }));
    expect(window.location.search).toContain("cut=tenderloin-filet");

    // Jump back to 3D Carcass Breakdown
    fireEvent.click(screen.getByRole("button", { name: /inspect tenderloin \/ filet mignon on 3d carcass/i }));
    expect(window.location.search).not.toContain("tab=yield");
    expect(screen.getByRole("button", { name: "Breakdown" })).toHaveAttribute("aria-current", "page");
  });
});
