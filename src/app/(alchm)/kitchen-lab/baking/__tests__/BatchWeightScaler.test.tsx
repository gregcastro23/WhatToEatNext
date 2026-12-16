/**
 * @jest-environment jsdom
 */
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import type { JSX } from "react";
import { formulaWeight } from "@/lib/baking/scaling";
import { DEFAULT_GOOD_ID } from "../bakingTabs";
import { FormulaPanel } from "../_lab/FormulaPanel";
import { presetById, useBakingLab } from "../_lab/useBakingLab";

function FormulaHarness(): JSX.Element {
  const lab = useBakingLab(presetById(DEFAULT_GOOD_ID));
  return <FormulaPanel lab={lab} />;
}

describe("BatchWeightScaler", () => {
  it("disables scaling when empty or matching the current batch weight, then scales and clears on submit", () => {
    const preset = presetById(DEFAULT_GOOD_ID);
    const initialWeight = formulaWeight(preset.formula);

    render(<FormulaHarness />);

    const targetInput = screen.getByLabelText<HTMLInputElement>("Target batch weight (g)");
    const scaleButton = screen.getByRole("button", { name: "Scale formula" });
    const currentOutput = screen.getByLabelText("Current batch weight");

    expect(scaleButton).toBeDisabled();
    expect(currentOutput).toHaveTextContent(`${initialWeight.toLocaleString("en-US", { maximumFractionDigits: 2 })} g`);

    fireEvent.change(targetInput, { target: { value: String(initialWeight) } });
    expect(scaleButton).toBeDisabled();

    fireEvent.change(targetInput, { target: { value: "0" } });
    expect(scaleButton).toBeDisabled();
    expect(targetInput).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(targetInput, { target: { value: "1200" } });
    expect(scaleButton).toBeEnabled();
    expect(targetInput).not.toHaveAttribute("aria-invalid");

    fireEvent.click(scaleButton);
    expect(currentOutput).toHaveTextContent("1,200 g");
    expect(targetInput.value).toBe("");
    expect(scaleButton).toBeDisabled();
  });

  it("clears an unsubmitted draft when Reset to original is clicked", () => {
    render(<FormulaHarness />);

    const flourInput = screen.getByLabelText("Bread flour grams");
    fireEvent.change(flourInput, { target: { value: "600" } });

    const targetInput = screen.getByLabelText<HTMLInputElement>("Target batch weight (g)");
    fireEvent.change(targetInput, { target: { value: "2000" } });
    expect(targetInput.value).toBe("2000");

    fireEvent.click(screen.getByRole("button", { name: "Reset to original" }));

    const resetInput = screen.getByLabelText<HTMLInputElement>("Target batch weight (g)");
    expect(resetInput.value).toBe("");
  });
});
