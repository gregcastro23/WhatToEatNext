/**
 * @jest-environment jsdom
 *
 * Integration tests for `<ButcherLabApp />` in a headless DOM environment:
 *  - Verifies automatic fallback to `ButcherSvgStage` when WebGL is unavailable
 *  - Verifies shared callback contract (`onSelectCut`, `onSliceAngleChange`)
 *  - Verifies SystemBadge epistemic boundary (`real` vs `alchm` on Elements tab)
 *  - Verifies executing a full Butcher's Block order round through the UI
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ButcherLabApp } from "@/app/(alchm)/kitchen-lab/butcher/_lab/ButcherLabApp";

jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

// Synchronous next/dynamic stand-in. jest.config sets resetModules, so an async
// import() inside a test would load a second React and break hooks; instead the
// loader's `.then((m) => m.X)` names the export and it is required up front.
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



describe("<ButcherLabApp />", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/kitchen-lab/butcher");
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        recipes: [
          {
            id: "pan-seared-ribeye",
            name: "Cast-Iron Pan-Seared Ribeye",
            cuisine: "American",
            description: "Basted with butter, thyme, and garlic.",
          },
        ],
      }),
    });
  });

  it("walks a sub-primal through successive products and keeps the carcass in sync", () => {
    render(<ButcherLabApp />);
    fireEvent.click(screen.getByRole("button", { name: "Fabrication walkthrough" }));
    const guide = within(screen.getByRole("region", { name: "Fabrication sequence" }));
    expect(guide.getByText(/boneless filet mignon/i)).toBeInTheDocument();
    expect(guide.getByRole("button", { name: "Previous step" })).toBeDisabled();
    let stage = within(screen.getByRole("group", { name: "Beef anatomical cut buttons" }));
    expect(stage.getByRole("button", { name: "Tenderloin / Filet Mignon" })).toHaveAttribute("aria-pressed", "true");
    expect(stage.queryByRole("button", { name: "Ribeye Steak" })).not.toBeInTheDocument();

    fireEvent.click(guide.getByRole("button", { name: "Next step" }));
    expect(guide.getByText(/boneless New York strip steak/i)).toBeInTheDocument();
    expect(guide.getByRole("button", { name: /Tenderloin.*Produced/ })).toHaveAttribute("data-completed", "true");
    expect(stage.getByRole("button", { name: "New York Strip" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(stage.getByRole("button", { name: "Tenderloin / Filet Mignon" }));
    let inspection = within(screen.getByRole("region", { name: "Finished piece details" }));
    expect(inspection.getByText("225 g")).toBeInTheDocument();
    expect(inspection.getByText("98.0%")).toBeInTheDocument();
    expect(inspection.getByText(/USDA retail-cut reference/)).toBeInTheDocument();
    expect(guide.getByRole("button", { name: /New York Strip.*This step/ })).toHaveAttribute("aria-current", "step");
    expect(window.location.search).toContain("cut=ny-strip");

    fireEvent.click(guide.getByRole("button", { name: "Finish sequence" }));
    expect(guide.getByText("Sequence complete")).toBeInTheDocument();
    expect(guide.getAllByRole("button", { name: /Produced/ })).toHaveLength(2);
    expect(stage.getByRole("button", { name: "New York Strip" })).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(guide.getByRole("button", { name: /New York Strip.*Produced/ }));
    inspection = within(screen.getByRole("region", { name: "Finished piece details" }));
    expect(inspection.getByText("350 g")).toBeInTheDocument();
    expect(inspection.getByText("90.0%")).toBeInTheDocument();
    expect(inspection.getByText("≈ 389 g")).toBeInTheDocument();
    expect(guide.getByText("Sequence complete")).toBeInTheDocument();
    expect(guide.getAllByRole("button", { name: /Produced/ })).toHaveLength(2);

    fireEvent.click(guide.getByRole("button", { name: "Previous step" }));
    expect(guide.getByRole("button", { name: /New York Strip.*This step/ })).toHaveAttribute("aria-current", "step");
    expect(screen.queryByRole("region", { name: "Finished piece details" })).not.toBeInTheDocument();
    fireEvent.click(guide.getByRole("button", { name: "Finish sequence" }));
    fireEvent.click(guide.getByRole("button", { name: "Restart sequence" }));
    expect(guide.queryByRole("button", { name: /Produced/ })).not.toBeInTheDocument();
    fireEvent.click(stage.getByRole("button", { name: "Tenderloin / Filet Mignon" }));
    expect(guide.getByText(/boneless filet mignon/i)).toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "Starting sub-primal" }), { target: { value: "pork-loin" } });
    stage = within(screen.getByRole("group", { name: "Pork anatomical cut buttons" }));
    expect(stage.getByRole("button", { name: "Pork Tenderloin" })).toHaveAttribute("aria-pressed", "true");
    expect(guide.getByText(/whole boneless pork tenderloin/i)).toBeInTheDocument();
    fireEvent.click(guide.getByRole("button", { name: "Next step" }));
    expect(guide.getByText("Bone-in center-cut pork loin chop.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Exit fabrication" }));
    expect(screen.queryByRole("region", { name: "Fabrication sequence" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Cut explorer and comparison atlas" })).toBeInTheDocument();
    expect(window.location.search).toContain("cut=pork-loin-chop");
  });

  it("updates the full sequence estimate and the inspected piece when starting weight changes", () => {
    render(<ButcherLabApp />);
    fireEvent.click(screen.getByRole("button", { name: "Fabrication walkthrough" }));
    const weight = screen.getByRole("spinbutton", { name: "Starting weight (kg)" });
    const select = screen.getByRole("combobox", { name: "Starting sub-primal" });
    fireEvent.change(weight, { target: { value: "10" } });
    let totals = within(screen.getByRole("region", { name: "Sequence weight estimate" }));
    expect(totals.getByText("75.6%")).toBeInTheDocument();
    expect(totals.getByText("7.557 kg", { exact: false })).toBeInTheDocument();
    expect(totals.getByText("0.00 kg")).toBeInTheDocument();
    expect(totals.getByText("2.386 kg")).toBeInTheDocument();

    const guide = within(screen.getByRole("region", { name: "Fabrication sequence" }));
    fireEvent.click(guide.getByRole("button", { name: "Next step" }));
    fireEvent.click(guide.getByRole("button", { name: /Tenderloin.*Produced/ }));
    const inspection = within(screen.getByRole("region", { name: "Finished piece details" }));
    expect(inspection.getByText("1.632 kg")).toBeInTheDocument();
    fireEvent.change(weight, { target: { value: "12.5" } });
    expect(inspection.getByText("2.04 kg")).toBeInTheDocument();
    expect(guide.getByRole("button", { name: /New York Strip.*This step/ })).toHaveAttribute("aria-current", "step");

    fireEvent.change(weight, { target: { value: "0" } });
    expect(weight).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("region", { name: "Sequence weight estimate" })).not.toBeInTheDocument();
    expect(inspection.getByText("225 g")).toBeInTheDocument();
    fireEvent.change(weight, { target: { value: "12.5" } });
    fireEvent.change(select, { target: { value: "pork-loin" } });
    expect(weight).toHaveValue(null);
    fireEvent.change(weight, { target: { value: "10" } });
    totals = within(screen.getByRole("region", { name: "Sequence weight estimate" }));
    expect(totals.getByText("Blade and sirloin ends")).toBeInTheDocument();
    expect(totals.getByText("1.999 kg")).toBeInTheDocument();
    expect(totals.getByText("83.3%")).toBeInTheDocument();
    fireEvent.change(select, { target: { value: "short-loin" } });
    expect(weight).toHaveValue(12.5);
  });

  it("switches fabrication and costing units without changing the underlying draft", () => {
    const app = render(<ButcherLabApp />);
    fireEvent.click(screen.getByRole("button", { name: "Fabrication walkthrough" }));
    fireEvent.change(screen.getByRole("spinbutton", { name: "Starting weight (kg)" }), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "lb", exact: true }));
    expect(screen.getByRole("spinbutton", { name: "Starting weight (lb)" })).toHaveValue(22.046);
    const estimate = within(screen.getByRole("region", { name: "Sequence weight estimate" }));
    expect(estimate.getByText("75.6%")).toBeInTheDocument();
    expect(estimate.getByText("13.062 lb")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Yield & Costing" }));
    fireEvent.click(screen.getByRole("button", { name: "Weigh a batch" }));
    fireEvent.change(screen.getByRole("spinbutton", { name: "Received weight (lb)" }), { target: { value: "2" } });
    fireEvent.change(screen.getByRole("spinbutton", { name: "Usable cut weight (lb)" }), { target: { value: "1" } });
    fireEvent.change(screen.getByRole("spinbutton", { name: "Fat trim (lb)" }), { target: { value: "1" } });
    fireEvent.change(screen.getByRole("spinbutton", { name: "Purchase price ($/lb)" }), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Save batch" }));
    expect(screen.getByRole("button", { name: "Batch saved" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "kg", exact: true }));
    expect(screen.getByRole("spinbutton", { name: "Received weight (kg)" })).toHaveValue(0.907);
    expect(screen.getByRole("button", { name: "Batch saved" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "lb", exact: true }));
    expect(screen.getByRole("spinbutton", { name: "Received weight (lb)" })).toHaveValue(2);
    app.unmount();

    window.history.replaceState(null, "", "/kitchen-lab/butcher");
    render(<ButcherLabApp />);
    expect(screen.getByRole("button", { name: "lb", exact: true })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Fabrication walkthrough" }));
    expect(screen.getByRole("spinbutton", { name: "Starting weight (lb)" })).toHaveValue(22.046);
  });

  it("opens costing from the selected cut, reconciles batch weights, and restores the cut's draft", () => {
    render(<ButcherLabApp />);
    const historyLength = window.history.length;
    fireEvent.click(screen.getByRole("button", { name: "Plan yield & cost" }));
    expect(window.location.search).toBe("?tab=yield");
    expect(window.history.length).toBe(historyLength + 1);
    const yieldTab = screen.getByRole("button", { name: "Yield & Costing" });
    expect(yieldTab).toHaveFocus();
    fireEvent.click(yieldTab);
    expect(window.history.length).toBe(historyLength + 1);
    expect(within(screen.getByRole("region", { name: "Purchase forecast" })).getByText("6.277 kg")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Weigh a batch" }));
    fireEvent.change(screen.getByLabelText(/received weight/i), { target: { value: "10" } });
    fireEvent.change(screen.getByLabelText(/usable cut weight/i), { target: { value: "7" } });
    fireEvent.change(screen.getByLabelText(/fat trim/i), { target: { value: "4" } });
    expect(screen.getByRole("status")).toHaveTextContent(/exceeds received weight by 1.00 kg/i);
    expect(screen.queryByText("70%")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/fat trim/i), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText(/purchase price/i), { target: { value: "14" } });
    fireEvent.change(screen.getByLabelText(/selling price/i), { target: { value: "25" } });
    expect(screen.getByText(/5 points above reference/i)).toBeInTheDocument();
    expect(screen.getByText("Unaccounted")).toBeInTheDocument();
    expect(screen.getByText("Meat-only margin").parentElement).toHaveTextContent("20%");

    fireEvent.click(screen.getByRole("button", { name: "Breakdown" }));
    fireEvent.click(screen.getByRole("button", { name: "Yield & Costing" }));
    expect(screen.getByLabelText(/usable cut weight/i)).toHaveValue(7);
    fireEvent.change(screen.getByRole("combobox", { name: "Species" }), { target: { value: "finfish" } });
    expect(screen.getByText(/published dressed-fish yield/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Plan portions" })).toHaveAttribute("aria-pressed", "true");
    expect(window.location.search).toContain("cut=center-fillet");

    fireEvent.change(screen.getByRole("combobox", { name: "Species" }), { target: { value: "beef" } });
    fireEvent.click(screen.getByRole("button", { name: "Clear batch weights" }));
    expect(screen.getByLabelText(/received weight/i)).toHaveValue(null);
    expect(screen.getByLabelText(/purchase price/i)).toHaveValue(14);
  });

  it("saves a measured batch to the browser log independently of the draft", () => {
    window.history.replaceState(null, "", "/kitchen-lab/butcher?tab=yield");
    const workbench = render(<ButcherLabApp />);

    fireEvent.click(screen.getByRole("button", { name: "Weigh a batch" }));
    const save = screen.getByRole("button", { name: "Save batch" });
    expect(save).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/received weight/i), { target: { value: "10" } });
    fireEvent.change(screen.getByLabelText(/usable cut weight/i), { target: { value: "7" } });
    fireEvent.change(screen.getByLabelText(/lot or batch reference/i), { target: { value: "LOT-104" } });
    fireEvent.click(save);

    const log = within(screen.getByRole("region", { name: "Batch log" }));
    expect(log.getByText("Lot LOT-104")).toBeInTheDocument();
    expect(log.getByText("70% yield")).toBeInTheDocument();
    const summary = within(log.getByLabelText("Logged batch summary"));
    expect(summary.getByText("70.0%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Batch saved" })).toBeDisabled();

    // A second weighing (60%) moves the weighted summary to 13 / 20 kg.
    fireEvent.change(screen.getByLabelText(/usable cut weight/i), { target: { value: "6" } });
    fireEvent.change(screen.getByLabelText(/lot or batch reference/i), { target: { value: "LOT-105" } });
    fireEvent.click(screen.getByRole("button", { name: "Save batch" }));
    expect(summary.getByText("65.0%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Batch saved" })).toBeDisabled();

    const trend = within(log.getByRole("region", { name: "Yield trend" }));
    const secondBatchValue = trend.getByRole("option", { name: /LOT-105/ }).getAttribute("value");
    if (!secondBatchValue) throw new Error("missing batch in trend");
    fireEvent.change(trend.getByLabelText("Inspect batch"), { target: { value: secondBatchValue } });
    expect(trend.getByText("60.0%")).toBeInTheDocument();
    expect(trend.getByText("-5 pts")).toBeInTheDocument();

    const secondEntry = log.getByText("60% yield").closest("details");
    if (!secondEntry) throw new Error("missing 60% entry");
    const entry = within(secondEntry);

    // The first click only asks; Cancel is focused, names the record, and keeps the entry.
    fireEvent.click(entry.getByRole("button", { name: "Delete batch…" }));
    const confirm = within(entry.getByRole("group", { name: "Delete this measured batch?" }));
    expect(confirm.getByText("Ribeye Steak")).toBeInTheDocument();
    expect(confirm.getByText("LOT-105")).toBeInTheDocument();
    expect(confirm.getByText("Saved")).toBeInTheDocument();
    expect(confirm.getByRole("button", { name: "Cancel" })).toHaveFocus();
    fireEvent.click(confirm.getByRole("button", { name: "Cancel" }));
    expect(entry.queryByRole("group", { name: "Delete this measured batch?" })).not.toBeInTheDocument();
    expect(entry.getByRole("button", { name: "Delete batch…" })).toHaveFocus();
    expect(log.getByText("60% yield")).toBeInTheDocument();

    // Escape also cancels.
    fireEvent.click(entry.getByRole("button", { name: "Delete batch…" }));
    fireEvent.keyDown(entry.getByRole("button", { name: "Cancel" }), { key: "Escape" });
    expect(entry.queryByRole("group", { name: "Delete this measured batch?" })).not.toBeInTheDocument();

    // A storage failure keeps the entry, the summary, and the saved state, and says so.
    fireEvent.click(entry.getByRole("button", { name: "Delete batch…" }));
    const removeItem = jest.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });
    fireEvent.click(entry.getByRole("button", { name: "Delete batch" }));
    removeItem.mockRestore();
    expect(entry.getByText(/could not be deleted\. it is still in the log/i)).toBeInTheDocument();
    expect(log.getByText("60% yield")).toBeInTheDocument();
    expect(summary.getByText("65.0%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Batch saved" })).toBeDisabled();

    // Success removes it, updates the summary, and unlocks the matching weighing.
    fireEvent.click(entry.getByRole("button", { name: "Delete batch" }));
    expect(log.queryByText("60% yield")).not.toBeInTheDocument();
    expect(summary.getByText("70.0%")).toBeInTheDocument();
    expect(log.getByText("Deleted Ribeye Steak batch, lot LOT-105.")).toBeInTheDocument();
    expect(trend.getByText("70.0%")).toBeInTheDocument();
    expect(trend.getByText(/record another batch/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Batch log" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Save batch" })).toBeEnabled();

    fireEvent.click(log.getByRole("button", { name: "Undo delete" }));
    expect(log.getByText("Restored Ribeye Steak batch, lot LOT-105.")).toBeInTheDocument();
    expect(summary.getByText("65.0%")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Batch saved" })).toBeDisabled();
    const restoredEntry = log.getByText("60% yield").closest("details");
    if (!restoredEntry) throw new Error("missing restored entry");
    fireEvent.click(within(restoredEntry).getByRole("button", { name: "Delete batch…" }));
    fireEvent.click(within(restoredEntry).getByRole("button", { name: "Delete batch" }));

    workbench.unmount();
    window.sessionStorage.clear();
    render(<ButcherLabApp />);
    const persistedLog = within(screen.getByRole("region", { name: "Batch log" }));
    expect(persistedLog.getByText("Lot LOT-104")).toBeInTheDocument();
    expect(persistedLog.queryByText("60% yield")).not.toBeInTheDocument();
    expect(persistedLog.getByRole("button", { name: "Export CSV for this cut" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Plan portions" })).toHaveAttribute("aria-pressed", "true");

    // Switch to another cut, view All cuts, and load Ribeye Steak back from the saved entry
    fireEvent.change(screen.getByRole("combobox", { name: "Species" }), { target: { value: "finfish" } });
    expect(persistedLog.getByText(/no batches have been saved for this cut/i)).toBeInTheDocument();
    expect(persistedLog.getByRole("button", { name: "Export CSV for this cut" })).toBeDisabled();
    fireEvent.click(persistedLog.getByRole("button", { name: "All cuts" }));
    expect(persistedLog.queryByRole("region", { name: "Yield trend" })).not.toBeInTheDocument();
    expect(persistedLog.getByRole("button", { name: "Export CSV for all cuts" })).toBeEnabled();
    fireEvent.click(persistedLog.getByText("Lot LOT-104"));
    fireEvent.click(persistedLog.getByRole("button", { name: "Load Ribeye Steak" }));
    expect(window.location.search).not.toContain("cut=center-fillet");
    expect(screen.getByRole("combobox", { name: "Cut", exact: true })).toHaveFocus();
  });

  it("keeps the yield comparison scoped and sorted while switching cuts and uses only valid plan inputs", () => {
    window.history.replaceState(null, "", "/kitchen-lab/butcher?tab=yield");
    render(<ButcherLabApp />);

    const board = within(screen.getByRole("region", { name: /yield comparison across cuts/i }));
    const allCuts = board.getByRole("button", { name: "All 52 cuts" });
    const sort = board.getByRole("button", { name: "Min Buy (Target)" });
    fireEvent.click(allCuts);
    fireEvent.change(board.getByRole("combobox", { name: "Sort by" }), { target: { value: "minBuy" } });
    const belly = board.getByRole("button", { name: /pork belly/i });
    belly.focus();
    fireEvent.click(belly);

    expect(allCuts).toHaveAttribute("aria-pressed", "true");
    expect(sort.closest("th")).toHaveAttribute("aria-sort", "ascending");
    expect(belly).toHaveFocus();
    expect(belly).toHaveAttribute("aria-pressed", "true");
    const bellyRow = within(board.getByRole("row", { name: /pork belly/i }));
    expect(bellyRow.getByRole("cell", { name: "5.162 kg" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/purchase price/i), { target: { value: "0" } });
    expect(bellyRow.getByRole("cell", { name: "$0.00" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/target portions/i), { target: { value: "" } });
    expect(board.getByText(/enter a valid target/i)).toBeInTheDocument();
    expect(bellyRow.queryByRole("cell", { name: "5.162 kg" })).not.toBeInTheDocument();
    expect(bellyRow.getAllByRole("cell", { name: "—" })).toHaveLength(2);
  });

  it("renders the headless 2D SVG fallback stage and switches species, cuts, and tabs cleanly", async () => {
    render(<ButcherLabApp />);

    // Real-physics SystemBadge on default Breakdown tab
    const banner = screen.getByRole("note");
    expect(banner).toHaveAttribute("data-system", "real");

    // Lazy stage resolves to 2D SVG fallback in jsdom
    await waitFor(() => {
      expect(screen.getByRole("img", { name: /beef anatomical primal/i })).toBeInTheDocument();
    });

    // Switch species to Pork and pick Pork Belly via shared SVG cut button callback
    fireEvent.click(screen.getByRole("button", { name: "Pork" }));
    await waitFor(() => {
      expect(screen.getByRole("img", { name: /pork anatomical primal/i })).toBeInTheDocument();
    });

    const bellyButtons = screen.getAllByRole("button", { name: /pork belly/i });
    const firstBellyBtn = bellyButtons[0];
    expect(firstBellyBtn).toBeDefined();
    if (firstBellyBtn) {
      fireEvent.click(firstBellyBtn);
    }
    expect(window.location.search).toContain("cut=pork-belly");

    // Switch to Elements tab -> banner must flip to `alchm` and grid switches to full-width single column
    fireEvent.click(screen.getByRole("button", { name: "Elements" }));
    expect(screen.getByRole("note")).toHaveAttribute("data-system", "alchm");
    expect(await screen.findByText(/pork belly: .*-led projection/i)).toBeInTheDocument();
    expect(document.querySelector(".bt-grid--single")).not.toBeNull();

    // Switch to Sources & Recipes tab -> displays USDA FDC record and mocked recipe link
    fireEvent.click(screen.getByRole("button", { name: "Sources & Recipes" }));
    expect(screen.getByRole("note")).toHaveAttribute("data-system", "real");
    await waitFor(() => {
      expect(screen.getByText("Cast-Iron Pan-Seared Ribeye")).toBeInTheDocument();
    });
  });

  it("syncs explode presets, renders overlay color legends, and sets full-width DonenessBandBar SVG", async () => {
    render(<ButcherLabApp />);

    const wholeBtn = screen.getByRole("button", { name: "Whole Carcass" });
    const explodedBtn = screen.getByRole("button", { name: "Exploded Primals" });
    const explodeSlider = screen.getByLabelText(/explode primals/i);

    expect(wholeBtn).toHaveAttribute("aria-pressed", "true");
    expect(explodeSlider).toHaveValue("0");

    fireEvent.change(explodeSlider, { target: { value: "1" } });
    expect(explodedBtn).toHaveAttribute("aria-pressed", "true");
    expect(wholeBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(wholeBtn);
    expect(wholeBtn).toHaveAttribute("aria-pressed", "true");
    expect(explodeSlider).toHaveValue("0");

    fireEvent.click(screen.getByRole("button", { name: "Fat class" }));
    expect(screen.getByLabelText("Color overlay legend")).toHaveTextContent(/≥20 g fat/i);

    fireEvent.click(screen.getByRole("button", { name: "Thermal & Grain" }));
    const bandSvg = await screen.findByRole("img", { name: /cross-section thickness/i });
    expect(bandSvg).toHaveAttribute("preserveAspectRatio", "none");
  });

  it("runs a complete Butcher's Block order and carve round via the headless SVG stage controls", async () => {
    render(<ButcherLabApp />);

    fireEvent.click(screen.getByRole("button", { name: "Butcher's Block" }));

    await waitFor(() => {
      expect(screen.getByText(/bistro strip order/i)).toBeInTheDocument();
    });

    // Select the requested NY Strip cut via the fallback stage button
    const stripButtons = screen.getAllByRole("button", { name: /new york strip/i });
    const stageStripBtn = stripButtons[0];
    expect(stageStripBtn).toBeDefined();
    if (stageStripBtn) {
      fireEvent.click(stageStripBtn);
    }

    // Dial 90-degree cross-grain knife angle directly via the fallback stage slider
    const svgAngleSlider = screen.getByLabelText(/2d knife angle/i);
    fireEvent.change(svgAngleSlider, { target: { value: "90" } });

    const massSlider = screen.getByLabelText(/portion trim mass/i);
    fireEvent.change(massSlider, { target: { value: "350" } });

    // Execute order via persistent aria-live="polite" scorecard region
    const liveStatus = screen.getByRole("status");
    expect(liveStatus).toHaveAttribute("aria-live", "polite");
    expect(liveStatus).toBeEmptyDOMElement();

    fireEvent.click(screen.getByRole("button", { name: /execute cut & fulfill order/i }));

    expect(screen.getByText(/scorecard: grade s/i)).toBeInTheDocument();
    expect(screen.getByText(/ticket fulfilled/i)).toBeInTheDocument();
    expect(liveStatus).toHaveTextContent(/scorecard: grade s/i);
  });
});
