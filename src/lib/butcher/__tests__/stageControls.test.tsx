import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { computeZoomedViewBox, useSvgStageCamera } from "@/app/(alchm)/kitchen-lab/butcher/_lab/svgStageCamera";
import type { ButcherStageProps } from "@/app/(alchm)/kitchen-lab/butcher/_lab/stageTypes";
import { useButcherStageRuntime } from "@/app/(alchm)/kitchen-lab/butcher/_lab/useStageRuntime";
import type { JSX } from "react";

jest.mock("@/app/(alchm)/kitchen-lab/butcher/_lab/stageLoop", () => ({
  ...jest.requireActual<typeof import("@/app/(alchm)/kitchen-lab/butcher/_lab/stageLoop")>(
    "@/app/(alchm)/kitchen-lab/butcher/_lab/stageLoop",
  ),
  pickCutAtClientPoint: () => "ribeye",
}));

function CameraHarness(props: ButcherStageProps): JSX.Element {
  const camera = useButcherStageRuntime(props);
  return (
    <>
      <canvas ref={camera.canvasRef} {...camera.pointerHandlers} aria-label="Test stage" />
      <span>{camera.zoomScale}×</span>
      <button type="button" onClick={camera.resetView} disabled={!camera.canResetView}>Reset View</button>
    </>
  );
}

function setupStage(): {
  readonly stage: HTMLElement;
  readonly onSelectCut: jest.Mock;
  readonly onSliceAngleChange: jest.Mock;
} {
  const onSelectCut = jest.fn();
  const onSliceAngleChange = jest.fn();
  render(<CameraHarness
    speciesId="beef"
    selectedCutId="ribeye"
    hoveredCutId={null}
    targetCutId={null}
    explodeFactor={0}
    colorMode="anatomical"
    framing="whole-carcass"
    showSlicePlane
    sliceAngleDeg={45}
    onSelectCut={onSelectCut}
    onHoverCut={jest.fn()}
    onSliceAngleChange={onSliceAngleChange}
  />);
  return { stage: screen.getByLabelText("Test stage"), onSelectCut, onSliceAngleChange };
}

function dispatchTouch(stage: HTMLElement, eventType: string, pointerId: number, clientX: number): void {
  const event = new MouseEvent(eventType, { bubbles: true, clientX, button: 0 });
  Object.defineProperties(event, {
    pointerId: { value: pointerId },
    pointerType: { value: "touch" },
  });
  fireEvent(stage, event);
}

describe("butcher stage camera interactions", () => {
  it("pinches in and out around the starting scale without selecting a cut on release", () => {
    const { stage, onSelectCut } = setupStage();
    dispatchTouch(stage, "pointerdown", 10, 100);
    dispatchTouch(stage, "pointerdown", 11, 200);
    dispatchTouch(stage, "pointermove", 11, 250);
    expect(screen.getByText("1.5×")).toBeInTheDocument();
    dispatchTouch(stage, "pointermove", 11, 180);
    expect(screen.getByText("0.8×")).toBeInTheDocument();
    dispatchTouch(stage, "pointerup", 10, 100);
    dispatchTouch(stage, "pointerup", 11, 180);
    expect(onSelectCut).not.toHaveBeenCalled();

    dispatchTouch(stage, "pointerdown", 12, 120);
    dispatchTouch(stage, "pointerup", 12, 120);
    expect(onSelectCut).toHaveBeenCalledWith("ribeye");
  });

  it("recovers from a canceled touch and makes manual orbit resettable", () => {
    const { stage, onSelectCut, onSliceAngleChange } = setupStage();
    dispatchTouch(stage, "pointerdown", 10, 100);
    dispatchTouch(stage, "pointercancel", 10, 100);
    dispatchTouch(stage, "pointerup", 10, 100);
    expect(onSelectCut).not.toHaveBeenCalled();

    const reset = screen.getByRole("button", { name: "Reset View" });
    expect(reset).toBeDisabled();
    fireEvent.keyDown(stage, { key: "ArrowRight", shiftKey: true });
    expect(onSliceAngleChange).toHaveBeenCalledWith(50);
    expect(reset).toBeDisabled();
    fireEvent.keyDown(stage, { key: "ArrowRight" });
    expect(reset).toBeEnabled();
    fireEvent.click(reset);
    expect(reset).toBeDisabled();
  });

  it("releases SVG focus and pan at the zoom floor and restores the base panorama", () => {
    const camera = renderHook(() => useSvgStageCamera("beef"));
    act(() => camera.result.current.focusOnCut());
    act(() => camera.result.current.panBy(50, 24));
    act(() => {
      camera.result.current.zoomOut();
      camera.result.current.zoomOut();
    });
    expect(camera.result.current).toMatchObject({ zoom: 1, focusCut: false, pan: { x: 0, y: 0 }, canReset: false });
    expect(computeZoomedViewBox({ baseViewBox: "0 0 640 320", zoom: 1, focusTarget: { x: 600, y: 100 }, pan: { x: 50, y: 24 } }))
      .toBe("0.0 0.0 640.0 320.0");
  });
});
