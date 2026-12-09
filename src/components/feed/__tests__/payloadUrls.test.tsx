/**
 * Feed cards, activity rows and agent items load and link only what the feed
 * rules allow, whatever a payload says.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RecentActivityItem } from "@/app/(alchm)/profile/[userId]/RecentActivityItem";
import { CookedDishCard } from "@/components/feed/CookedDishCard";
import { AgentEventCard, RecipePostCard } from "@/components/feed/HistoricalAgentFeedItems";
import { TableMemoryCard } from "@/components/feed/TableMemoryCard";
import { AgentsFeedThread } from "@/components/home/AgentsFeedThread";
import type { TableMemoryPayload } from "@/types/table";

jest.mock("@/components/feed/FeedEngagementBar", () => ({
  __esModule: true,
  default: () => null,
  FeedEngagementBar: () => null,
}));
jest.mock("@/components/feed/FeedAudioPlayer", () => {
  const { createElement } = jest.requireActual<typeof import("react")>("react");
  return {
    FeedAudioPlayer: ({ src }: { src: string }) => createElement("span", { "data-testid": "audio", "data-src": src }),
  };
});
jest.mock("@/lib/feed/historicalAgentFeedSource", () => ({
  fetchHistoricalAgentFeed: () => Promise.resolve([]),
}));

const MEDIA = "https://assets.alchm.kitchen";
const CREATED = "2026-11-01T00:00:00.000Z";

function tableMemory(overrides: Partial<TableMemoryPayload>): TableMemoryPayload {
  return {
    card: "table_memory",
    tableId: "table-1",
    title: "Harvest supper",
    scheduledAt: CREATED,
    closedAt: CREATED,
    venue: { type: "home" },
    guests: [],
    guestCount: 2,
    menu: [],
    photoUrls: [],
    shareName: true,
    ...overrides,
  };
}

const imageSources = (container: HTMLElement): Array<string | null> =>
  [...container.querySelectorAll("img")].map((image) => image.getAttribute("src"));

const linkTargets = (container: HTMLElement): Array<string | null> =>
  [...container.querySelectorAll("a")].map((anchor) => anchor.getAttribute("href"));

describe("CookedDishCard", () => {
  it.each(["/api/x", "https://other.example/p.jpg", `${MEDIA}/avatars/p.jpg`])("shows no photo for %s", (photoUrl) => {
    const { container } = render(<CookedDishCard eventId="e1" createdAtLabel="now" meta={{ photoUrl }} />);
    expect(imageSources(container)).toEqual([]);
  });

  it("shows a stored cook photo", () => {
    const photoUrl = `${MEDIA}/cook-photos/user-1/abc.jpg`;
    const { container } = render(<CookedDishCard eventId="e1" createdAtLabel="now" meta={{ photoUrl }} />);
    expect(imageSources(container)).toEqual([photoUrl]);
  });

  it("links a recipe id only as one page segment", () => {
    const { container } = render(
      <CookedDishCard eventId="e1" createdAtLabel="now" meta={{ recipeId: "..", recipeName: "Soup" }} />,
    );
    expect(linkTargets(container)).toEqual([]);
  });
});

describe("TableMemoryCard", () => {
  it("shows no unsafe photo and no escaping table link", () => {
    const meta = tableMemory({ photoUrls: ["/api/x"], tableId: "../api/x" });
    const { container } = render(<TableMemoryCard meta={meta} createdAtLabel="now" actorName="Host" />);
    expect(imageSources(container)).toEqual([]);
    expect(linkTargets(container)).toEqual([]);
    expect(screen.getByText("Harvest supper")).toBeInTheDocument();
  });

  it("shows a stored table photo and links the table", () => {
    const photo = `${MEDIA}/table-photos/table-1/abc.webp`;
    const { container } = render(
      <TableMemoryCard meta={tableMemory({ photoUrls: [photo] })} createdAtLabel="now" actorName="Host" />,
    );
    expect(imageSources(container)).toEqual([photo]);
    expect(linkTargets(container)).toEqual(["/tables/table-1"]);
  });
});

const agent = { id: "a1", name: "Agent", kind: "historical" as const, hasBirthchart: true };

describe("historical agent items", () => {
  it("drops an unsafe link and audio address", () => {
    const { container } = render(
      <AgentEventCard
        item={{ id: "e1", type: "agent_event", agent, action: "spoke.", icon: "x", href: "/api/x", audioUrl: "/api/x", createdAt: CREATED }}
      />,
    );
    expect(linkTargets(container)).toEqual(["/profile/a1"]);
    expect(screen.queryByTestId("audio")).not.toBeInTheDocument();
  });

  it("keeps a page link and a stored audio file", () => {
    const audioUrl = `${MEDIA}/audio/a.mp3`;
    const { container } = render(
      <AgentEventCard
        item={{ id: "e1", type: "agent_event", agent, action: "spoke.", icon: "x", href: "/recipes/x", audioUrl, createdAt: CREATED }}
      />,
    );
    expect(linkTargets(container)).toEqual(["/profile/a1", "/recipes/x"]);
    expect(screen.getByTestId("audio")).toHaveAttribute("data-src", audioUrl);
  });

  it("links a posted recipe only as one page segment", () => {
    const { container } = render(
      <RecipePostCard
        item={{ id: "p1", type: "recipe_post", agent, recipe: { name: "Stew", id: "../../api/x" }, createdAt: CREATED }}
      />,
    );
    expect(linkTargets(container)).toEqual(["/profile/a1"]);
  });

  it("links an agent profile id only as one page segment", () => {
    const { container } = render(
      <AgentEventCard
        item={{ id: "e1", type: "agent_event", agent: { ...agent, id: "../../api/x" }, action: "spoke.", icon: "x", createdAt: CREATED }}
      />,
    );
    expect(linkTargets(container)).toEqual([]);
  });
});

describe("RecentActivityItem", () => {
  it("ignores a version path outside the saved versions", () => {
    const { container } = render(
      <RecentActivityItem
        event={{ id: "e1", eventType: "made_it", metadataPayload: { versionPath: "/api/x" }, createdAt: CREATED }}
      />,
    );
    expect(linkTargets(container).filter((href) => href?.startsWith("/api"))).toEqual([]);
  });
});

describe("AgentsFeedThread", () => {
  afterEach(() => jest.restoreAllMocks());

  it("links a custom event's recipe only as one page segment", async () => {
    const events = [
      {
        id: "e1",
        eventType: "recipe_generation",
        action: "cooked something.",
        metadataPayload: { recipeId: "../../api/x" },
        createdAt: CREATED,
      },
    ];
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ success: true, events }), text: async () => JSON.stringify({ success: true, events }) });

    const { container } = render(<AgentsFeedThread />);
    fireEvent.click(screen.getByRole("button"));
    await waitFor(() => expect(screen.getByText("cooked something.")).toBeInTheDocument());

    const targets = linkTargets(container).filter((href) => href !== "/feed");
    expect(targets.filter((href) => href?.includes("api/x"))).toEqual([]);
  });
});
