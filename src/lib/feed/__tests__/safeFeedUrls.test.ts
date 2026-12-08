/**
 * Feed data may name only pages of this app, other sites' pages over https, and
 * files in our public media storage.
 */
import {
  feedAudioUrl,
  feedIdPath,
  feedLinkHref,
  feedPhotoUrl,
  feedVersionPath,
  plainFeedId,
} from "@/lib/feed/safeFeedUrls";

const MEDIA = "https://assets.alchm.kitchen";

describe("plainFeedId", () => {
  it.each(["tea-12345", "cosmic-1700000000-ab12", "3f0c1a2b-1111-4222-8333-444455556666", "Crème brûlée"])(
    "keeps %s",
    (id) => {
      expect(plainFeedId(id)).toBe(id);
    },
  );

  it.each([
    "",
    ".",
    "..",
    "../api/x",
    "a/b",
    "a\\b",
    "a?b",
    "a#b",
    "a%2eb",
    "a\nb",
    "a\ud800",
    "x".repeat(201),
    7,
    null,
    undefined,
  ])("refuses %p", (value) => {
    expect(plainFeedId(value)).toBeNull();
  });
});

describe("feedIdPath", () => {
  it("encodes the id as one segment", () => {
    expect(feedIdPath("/recipes", "a b&c")).toBe("/recipes/a%20b%26c");
  });

  it("gives no link for a dot segment", () => {
    expect(feedIdPath("/tables", "..")).toBeUndefined();
  });
});

describe("feedPhotoUrl", () => {
  it.each([`${MEDIA}/cook-photos/user-1/abc.jpg`, `${MEDIA}/table-photos/table-1/abc.webp`])(
    "keeps %s",
    (url) => {
      expect(feedPhotoUrl(url)).toBe(url);
    },
  );

  it.each([
    "/api/x",
    "cook-photos/a.jpg",
    "https://other.example/cook-photos/a.jpg",
    "https://assets.alchm.kitchen.example/cook-photos/a.jpg",
    "http://assets.alchm.kitchen/cook-photos/a.jpg",
    "https://user:pass@assets.alchm.kitchen/cook-photos/a.jpg",
    `${MEDIA}/avatars/user-1/a.jpg`,
    `${MEDIA}/cook-photos/../avatars/a.jpg`,
    `${MEDIA}/cook-photos/%2e%2e/avatars/a.jpg`,
    "data:image/png;base64,AA==",
    null,
  ])("refuses %p", (url) => {
    expect(feedPhotoUrl(url)).toBeNull();
  });
});

describe("feedAudioUrl", () => {
  it("keeps a file in media storage", () => {
    expect(feedAudioUrl(`${MEDIA}/audio/solar.mp3`)).toBe(`${MEDIA}/audio/solar.mp3`);
  });

  it.each(["/api/x", "https://other.example/a.mp3", "http://assets.alchm.kitchen/a.mp3", 4])(
    "refuses %p",
    (url) => {
      expect(feedAudioUrl(url)).toBeNull();
    },
  );
});

describe("feedLinkHref", () => {
  it.each(["/recipes/x", "/feed?tab=transmute", "https://agents.alchm.kitchen/chat/x"])("keeps %s", (href) => {
    expect(feedLinkHref(href)).toBe(href);
  });

  it.each([
    "/api/x",
    "https://alchm.kitchen/api/x",
    "https://other.example/_next/x",
    "javascript:alert(1)",
    "http://other.example/x",
    "//other.example/x",
    "recipes/x",
    undefined,
  ])("refuses %p", (href) => {
    expect(feedLinkHref(href)).toBeNull();
  });
});

describe("feedVersionPath", () => {
  it("keeps an in-app saved-version page", () => {
    expect(feedVersionPath("/recipes/versions/ver-456", undefined)).toBe("/recipes/versions/ver-456");
  });

  it("falls back to the version id for any other path", () => {
    expect(feedVersionPath("/api/x", "ver-1")).toBe("/recipes/versions/ver-1");
  });

  it.each(["/api/x", "/recipes/versions/a/../../x", "/recipes/versions/a/b", "https://other.example/recipes/versions/a"])(
    "gives no link for %s without an id",
    (path) => {
      expect(feedVersionPath(path, undefined)).toBeUndefined();
    },
  );
});
