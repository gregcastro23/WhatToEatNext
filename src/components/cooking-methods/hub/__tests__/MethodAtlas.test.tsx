/**
 * @jest-environment jsdom
 */
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import MethodAtlas, { type MethodAtlasGroup } from "../MethodAtlas";

const GROUPS: readonly MethodAtlasGroup[] = [
  {
    id: "dry",
    title: "Dry heat",
    subtitle: "Conduction and radiation",
    cards: [
      {
        id: "baking",
        searchableText: "Baking Crème Brûlée crust oven convection",
        content: <article>Dry Baking Card</article>,
      },
      {
        id: "searing",
        searchableText: "Pan Searing cast iron skillet steak",
        content: <article>Pan Searing Card</article>,
      },
    ],
  },
  {
    id: "wet",
    title: "Wet heat",
    subtitle: "Convection and immersion",
    cards: [
      {
        id: "poaching",
        searchableText: "Poaching simmering water eggs",
        content: <article>Poaching Card</article>,
      },
    ],
  },
];

describe("MethodAtlas", () => {
  it("filters across multi-word queries ignoring diacritics and case", () => {
    render(<MethodAtlas groups={GROUPS} />);

    expect(screen.getByRole("status")).toHaveTextContent("3 methods");

    const searchInput = screen.getByLabelText("Search methods");
    fireEvent.change(searchInput, { target: { value: "creme oven" } });

    expect(screen.getByRole("status")).toHaveTextContent("1 method");
    expect(screen.getByText("Dry Baking Card")).toBeInTheDocument();
    expect(screen.queryByText("Pan Searing Card")).not.toBeInTheDocument();
    expect(screen.queryByText("Poaching Card")).not.toBeInTheDocument();
  });

  it("filters by category, reports empty state, and resets with focus on Clear filters", () => {
    render(<MethodAtlas groups={GROUPS} />);

    const searchInput = screen.getByLabelText("Search methods");
    const categorySelect = screen.getByLabelText("Category");

    fireEvent.change(categorySelect, { target: { value: "wet" } });
    expect(screen.getByRole("status")).toHaveTextContent("1 method");
    expect(screen.getByText("Poaching Card")).toBeInTheDocument();
    expect(screen.queryByText("Dry Baking Card")).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "convection" } });
    expect(screen.getByRole("status")).toHaveTextContent("No cooking methods match.");

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(searchInput).toHaveFocus();
    expect(searchInput).toHaveValue("");
    expect(categorySelect).toHaveValue("all");
    expect(screen.getByRole("status")).toHaveTextContent("3 methods");
    expect(screen.getByText("Dry Baking Card")).toBeInTheDocument();
  });
});
