/**
 * Narrated feed links come from payloads other users and agents write, so every
 * branch keeps them on an app page or in media storage.
 */
import { narrateFeedEvent } from "@/lib/feed/eventNarration";

const ESCAPING_ID = "../../api/x";
const APP_PAGE = /^\/(?:recipes|generated-recipe|tables|recipes\/versions)\/[^/?#]+$/;

describe("narrateFeedEvent links", () => {
  it.each([
    ["recipe_generation", { recipeId: ESCAPING_ID }],
    ["recipe_generation", { recipeId: ESCAPING_ID, source: "catalog_review" }],
    ["recipe_review", { recipe_id: ESCAPING_ID }],
    ["made_it", { recipeId: ESCAPING_ID }],
    ["multimodal_cooking_step", { recipeId: ESCAPING_ID }],
    ["agent_audio_narration", { recipeId: ESCAPING_ID }],
    ["agent_audio_narration", { audioUrl: "/api/x" }],
    ["transit_audio_note", { audioUrl: "https://other.example/a.mp3" }],
    ["table_memory", { tableId: ESCAPING_ID }],
    ["recipe_adapted", { versionPath: "/api/x" }],
    ["recipe_adapted", { versionId: ESCAPING_ID }],
  ])("%s never links outside its page for %p", (type, meta) => {
    const { href } = narrateFeedEvent(type, meta);
    expect(href === undefined || APP_PAGE.test(href)).toBe(true);
  });

  it.each([
    ["recipe_generation", { recipeId: "cosmic-1-ab" }, "/generated-recipe/cosmic-1-ab"],
    ["table_memory", { tableId: "0b7a" }, "/tables/0b7a"],
    ["recipe_adapted", { versionId: "ver-9", versionPath: "/recipes/versions/ver-9" }, "/recipes/versions/ver-9"],
    ["made_it", { recipeId: "italian-risotto" }, "/recipes/italian-risotto"],
  ])("%s keeps its page link", (type, meta, expected) => {
    expect(narrateFeedEvent(type, meta).href).toBe(expected);
  });
});
