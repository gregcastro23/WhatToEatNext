import { render } from "@testing-library/react";
import { openPrebuilt } from "@/__tests__/helpers/openPrebuilt";
import CuisinesPage from "../CuisinesPageClient";

jest.mock("next/dynamic", () => () => () => null);

describe("CuisinesPageClient", () => {
  it("renders without a nested <main> landmark", () => {
    const { container, unmount } = render(<CuisinesPage />);
    expect(container.querySelectorAll("main")).toHaveLength(0);
    unmount();
  });

  it("hydrates cleanly across clock drift", async () => {
    const opened = await openPrebuilt(<CuisinesPage />, {
      builtAt: "2026-12-16T08:00:00Z",
      openedAt: "2026-12-22T22:00:00Z",
    });
    try {
      expect(opened.errors).toEqual([]);
    } finally {
      await opened.close();
    }
  });
});
