/**
 * Verifies SocialSection surfaces historical agent ratings and reflections from
 * /api/recipes/[recipeId]/history alongside human community tips, upgrades legacy
 * esoteric boilerplate reviews on read, provides visual card parity, and links
 * safely to user/agent profiles.
 */

jest.mock("next-auth/react", () => ({
  useSession: () => ({ data: null, status: "unauthenticated" }),
}));

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import React from "react";
import { SocialSection } from "../SocialSection";

describe("SocialSection historical agent reflections & ratings", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    cleanup();
    global.fetch = originalFetch;
  });

  it("fetches /history?authorType=agent and displays historical agent ratings and notes with profile links", async () => {
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/community-tips")) {
        return new Response(
          JSON.stringify({
            tips: [
              {
                author: "Chef Ada",
                authorId: "user-ada-1",
                rating: 5,
                tip: "Toasting the millet for two minutes before simmering deepens the nutty aroma.",
                postedAt: "2026-11-18T10:00:00.000Z",
              },
              {
                author: "Anonymous cook",
                rating: 4,
                tip: "Added lemon zest at the end.",
                postedAt: "2026-11-17T10:00:00.000Z",
              },
            ],
            totalTips: 2,
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (url.includes("/history")) {
        return new Response(
          JSON.stringify({
            success: true,
            items: [
              {
                id: "ref-1",
                author: {
                  id: "agent-1",
                  name: "Leonardo da Vinci",
                  slug: "leonardo-da-vinci",
                  isAgent: true,
                },
                source: "historical_reflection",
                review: "Rosemary and millet align in bright balance.",
                score: 4.5,
                createdAt: "2026-11-17T20:00:00.000Z",
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(JSON.stringify({ authenticated: false, madeCount: 0 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    render(<SocialSection recipeId="recipe-123" recipeName="Rosemary Millet Cake" />);

    await waitFor(() => {
      expect(screen.getByText("Historical Council Ratings & Notes")).toBeTruthy();
    });
    const reviewNode = screen.getByText("Rosemary and millet align in bright balance.");
    const listItem = reviewNode.closest("li");
    expect(listItem).not.toBeNull();
    if (listItem) {
      const agentLink = within(listItem).getByRole("link", { name: "Leonardo da Vinci" });
      expect(agentLink).toHaveAttribute("href", "/profile/leonardo-da-vinci");
      expect(within(listItem).getByText(/4\.5\/5/)).toBeTruthy();
    }

    const humanLink = screen.getByRole("link", { name: "Chef Ada" });
    expect(humanLink).toHaveAttribute("href", "/profile/user-ada-1");

    // Anonymous cook has no profile link
    expect(screen.queryByRole("link", { name: "Anonymous cook" })).toBeNull();
    expect(screen.getByText("Anonymous cook")).toBeTruthy();
  });

  it("upgrades legacy esoteric boilerplate reviews on read and collapses lists beyond 3 notes", async () => {
    const legacyText =
      'From the perspective of Victorian English tradition, "Authentic Beef Bulgogi" brings together beef ribeye or sirloin, soy sauce, brown sugar or honey with Water-aligned clarity. In keeping with Charles Dickens\'s culinary ethos — Dickens used food as social commentary. His n... — this preparation sustains focus and vitality without excess.';

    const items = [
      {
        id: "ref-legacy",
        author: { id: "a1", name: "Charles Dickens", slug: "charles-dickens", isAgent: true },
        source: "historical_reflection",
        review: legacyText,
        score: 4.5,
        createdAt: "2026-11-18T12:00:00.000Z",
      },
      {
        id: "ref-2",
        author: { id: "a2", name: "Lewis Carroll", slug: "lewis-carroll", isAgent: true },
        source: "historical_reflection",
        review: "Clean sear on the ribeye and crisp balance.",
        score: 4,
        createdAt: "2026-11-17T12:00:00.000Z",
      },
      {
        id: "ref-3",
        author: { id: "a3", name: "Confucius", slug: "confucius", isAgent: true },
        source: "historical_reflection",
        review: "Even knife cuts keep the marinade balanced.",
        score: 5,
        createdAt: "2026-11-16T12:00:00.000Z",
      },
      {
        id: "ref-4",
        author: { id: "a4", name: "Socrates", slug: "socrates", isAgent: true },
        source: "historical_reflection",
        review: "Restraint with sweetness lets the sear shine.",
        score: 4,
        createdAt: "2026-11-15T12:00:00.000Z",
      },
    ];

    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/community-tips")) {
        return new Response(JSON.stringify({ tips: [], totalTips: 0 }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      if (url.includes("/history")) {
        return new Response(JSON.stringify({ success: true, items }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ authenticated: false, madeCount: 0 }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    });

    render(<SocialSection recipeId="recipe-bulgogi" recipeName="Authentic Beef Bulgogi" />);

    await waitFor(() => {
      expect(screen.getByText("Charles Dickens")).toBeTruthy();
    });

    // Legacy esoteric copy was upgraded cleanly on read
    expect(screen.queryByText(/From the perspective of/)).toBeNull();
    expect(screen.queryByText(/His n\.\.\./)).toBeNull();
    expect(screen.getByText(/Authentic Beef Bulgogi/)).toBeTruthy();

    // 4th card is collapsed until expanded (note: "Socrates" also appears in council picker)
    expect(screen.queryByText("Restraint with sweetness lets the sear shine.")).toBeNull();
    const expandBtn = screen.getByRole("button", { name: "Show all 4 council notes" });
    fireEvent.click(expandBtn);
    expect(screen.getByText("Restraint with sweetness lets the sear shine.")).toBeTruthy();
  });
});
