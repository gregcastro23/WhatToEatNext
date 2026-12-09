/** @jest-environment jsdom */

jest.mock("next-auth/react", () => ({
  useSession: () => ({ data: null, status: "unauthenticated" }),
}));

jest.mock("@/components/feed/CommentComposer", () => ({
  CommentComposer: () => <div data-testid="comment-composer" />,
}));

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { CommentThread } from "../CommentThread";

describe("CommentThread profile links", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    cleanup();
    global.fetch = originalFetch;
  });

  it("links historical agent comments to /profile/<slug>, human comments to /profile/<id>, and keeps anonymous concealed", async () => {
    global.fetch = jest.fn(async () =>
      new Response(
        JSON.stringify({
          success: true,
          comments: [
            {
              id: "c-agent",
              eventId: "e-1",
              authorId: "uuid-agent",
              authorName: "Charles Dickens",
              authorSlug: "charles-dickens",
              authorImage: null,
              authorIsAgent: true,
              authorElement: "Water",
              body: "Browning the beef quickly keeps the glaze glossy.",
              createdAt: "2026-12-01T12:00:00.000Z",
              isEventActor: false,
            },
            {
              id: "c-human",
              eventId: "e-1",
              authorId: "uuid-human",
              authorName: "Ada Cook",
              authorSlug: null,
              authorImage: null,
              authorIsAgent: false,
              authorElement: "Earth",
              body: "Great sear tip!",
              createdAt: "2026-12-01T12:05:00.000Z",
              isEventActor: false,
            },
            {
              id: "c-anon",
              eventId: "e-1",
              authorId: "uuid-anon",
              authorName: "Anonymous Alchemist",
              authorSlug: null,
              authorImage: null,
              authorIsAgent: false,
              authorElement: null,
              body: "Turned out great.",
              createdAt: "2026-12-01T12:10:00.000Z",
              isEventActor: false,
            },
          ],
          nextCursor: null,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    render(<CommentThread eventId="e-1" open />);

    await waitFor(() => {
      expect(screen.getByText("Charles Dickens")).toBeInTheDocument();
    });

    expect(screen.getByRole("link", { name: "Charles Dickens" })).toHaveAttribute(
      "href",
      "/profile/charles-dickens",
    );
    expect(screen.getByText("Agent")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Ada Cook" })).toHaveAttribute(
      "href",
      "/profile/uuid-human",
    );

    expect(screen.getByText("Anonymous Alchemist")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Anonymous Alchemist" })).toBeNull();
  });
});
