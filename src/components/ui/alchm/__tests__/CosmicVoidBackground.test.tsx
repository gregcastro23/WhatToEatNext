import { render } from "@testing-library/react";
import { openPrebuilt } from "@/__tests__/helpers/openPrebuilt";
import CosmicVoidBackground from "../CosmicVoidBackground";

describe("CosmicVoidBackground", () => {
  it("never calls Math.random during render", () => {
    const randomSpy = jest.spyOn(Math, "random");
    try {
      const { unmount } = render(<CosmicVoidBackground intensity="low" />);
      expect(randomSpy).not.toHaveBeenCalled();
      unmount();
    } finally {
      randomSpy.mockRestore();
    }
  });

  it("hydrates cleanly across clock drift", async () => {
    const opened = await openPrebuilt(<CosmicVoidBackground intensity="low" />, {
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
