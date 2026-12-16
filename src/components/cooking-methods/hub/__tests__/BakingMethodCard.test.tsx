/**
 * @jest-environment jsdom
 */
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { getCookingMethodPillar } from "@/constants/alchemicalPillars";
import BakingMethodCard from "../BakingMethodCard";

describe("BakingMethodCard", () => {
  it("names the elements of baking's own pillar", () => {
    render(<BakingMethodCard />);

    expect(getCookingMethodPillar("baking")?.elementalAssociations).toEqual({ primary: "Fire", secondary: "Earth" });
    expect(screen.getAllByText(/^\+/).map((chip) => chip.textContent)).toEqual(["+FIRE", "+EARTH"]);
  });

  it("gives an oven range that covers the three lab presets its guide opens", () => {
    render(<BakingMethodCard />);

    expect(screen.getByText("347–482°F / 175–250°C")).toBeInTheDocument();
  });

  it("links to the guide and to the oven simulator", () => {
    render(<BakingMethodCard />);

    expect(screen.getByRole("link", { name: "View method Baking" })).toHaveAttribute("href", "/cooking-methods/baking");
    expect(screen.getByRole("link", { name: "Open Baking Lab" })).toHaveAttribute("href", "/kitchen-lab/baking?tab=oven");
  });
});
