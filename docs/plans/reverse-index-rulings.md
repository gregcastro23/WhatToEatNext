# Ingredient Reverse-Index Rulings (2026-09-24)

**Status:** All build steps 1 (`#883`), 2 (`#1062`), 3 (`#1136`), 4, 5 (`#1137`), 6 (curated tables + parentheses + allowlist ratchet), and 7 (new USDA FDC cards & synonym closure), plus Ruling 16 (`#882`), are **DONE** (Rulings 1–23 complete).
**Provenance:** Owner rulings answered 2026-09-24 after PR `#882` (omnibar recipe-line mapping). Transcribed into the repository from operator session notes so the decisions and build sequence are versioned alongside `docs/plans/omnibar-search-plan.md`.

---

## Approved Build Order & Current Status

1. **Step 1 — Non-card slug fallback + plurals** ✅ **DONE (`#883` / `9fbdc617`, `db07fa0c`)**
   - `resolveIngredientSlug(input, accepts?)` slug filter, plural last-word matching, NFKD mark stripping, matcher moved to `src/data/ingredientContainment.ts`.
   - Unresolved lines dropped `377 -> 273`; beef `43 -> 86`.
2. **Step 2 — Derived products (`derived` flag + hyphen rule; Rulings 1, 2, 4, 11 hyphen, 12, 17)** ✅ **DONE (`#1062` / `51294845`)**
   - Added typed `DERIVED_HEADS` table (`src/lib/search/derivedHeads.ts`: 15 heads across `butter`, `flour`/`meal`/`starch`, `milk`/`cream`/`water`, `oil`/`vinegar`/`extract`/`syrup`, `stock`/`broth`, `sauce`/`paste`) plus `NON_DERIVED_HEAD_MODIFIERS` (`"ice"`, `"white bread"`, `"nuoc cham"`) and `DERIVED_GAP_BLOCKERS`.
   - Replaced `PRODUCT_HEADS = {"butter"}` exclusion with clause-preserving `containmentDetailMatcher` (`src/data/ingredientContainment.ts`), `resolveIngredientSlugMatch` (`src/data/ingredientRecipeIndex.ts`), plural-only catalog derived fallback & Ruling 11 hyphen compound splitting (`src/lib/search/ingredientKeys.ts`).
   - Added `derived: boolean` to `RecipeUse` / `keysForLine` / `rankRecipeUses` (`src/lib/search/recipeIngredientIndex.ts`), `coverage.ts`, `ContainingRecipeRow`, `OmnibarResponseSchema` (`.default(false)` for cached payloads), `DossierRecipe`, `omnibarRows.ts`, `SearchResultsView.tsx`, `DossierDetailPanels.tsx`, `lineAudit.ts`, and `scripts/probeRecipeLineKeys.ts`.
   - Measured over `1,113` static recipes / `2,675` distinct lines (`2026-11-22`): `unit-word: 0 -> 0`, `generic: 5 -> 2` (`corn`/`garbanzo`/`oat flour` resolved; `date sugar` & `ice water` left), `modifier: 44 -> 19`, `unresolved: 248 -> 243` (`peanut`/`coconut butter`, `white miso paste`), `derived: 80`; hero recipeCount deltas (`peanuts` `-> 26`, `oats` `-> 11`, `ginger` `-> 121`, `miso` `0 -> 1`, `fig` `0 -> 1`); before/after diet diff across all `1,113` recipes: `vegan 412 -> 412`, `vegetarian 676 -> 676` (`0` regressions, verified with plant-derived positive and animal-derived negative controls).
3. **Step 3 — List split + exact-name guard (Rulings 9–11 `"and"` / `"&"` / comma lists + Ruling 21)** ✅ **DONE (`#1136` / `c2576e94`)**
   - Added typed curated prep-note stoplist (`src/lib/search/prepNotes.ts`: `PREP_NOTE_LEADS` with `scope: "corpus" | "ruling"` and per-row `basis`, excluding `"fresh"` and `"dried"`), exposed Ruling 10 `isExact` (`lookupExact`) on `IngredientKeyResolver` (`src/lib/search/ingredientKeys.ts`), and wired `splitAlternativeSides` (`and/or`, `or`, non-fraction `/`) + Ruling 21 comma/conjunction list splitting with trailing prep-note stripping and generic-`juice` portion guard in `src/lib/search/recipeIngredientIndex.ts`.
   - Measured over `1,113` static recipes / `2,675` distinct lines (`2026-12-08`): `unit-word: 0`, `generic: 4` (all ruled), `modifier: 13` (all ruled), `unruled: 0`, `stale: 0`, `unresolved: 236`, `derived: 78`; `57` lines expanded across `33` ingredients (`pepper` `+16`, `sea_salt` `+16`, `salt` `+14`, `almonds` `+4`, `cloves` `+4`, `cilantro`/`mint`/`onion`/`pork` `+3`, `anise`/`cinnamon`/`cumin`/`dill`/`flour`/`garlic`/`lime`/`pecans`/`raisins`/`tomato` `+2`, etc.); before/after diet diff across all `1,113` recipes: `vegan 412 -> 412`, `vegetarian 676 -> 676` (`0` flips).
4. **Step 4 — Curated tables (class heads, compounds, meat cuts) + parentheses (Rulings 5, 7, 8, 15, 17; Part words Ruling 6)** ✅ **DONE**
   - Added curated typed tables with explicit `basis` strings in `src/lib/search/lineRulings.ts`: `FALSE_COMPOUND_ALIASES` (5 rows: `brown turkey figs`, `mustard greens -> null`, `water spinach -> null`, `white bread flour`, `pomegranate molasses`), `CLASS_HEAD_RULES` (13 rows covering `jalapeño pepper`, `parmesan cheese`, `semolina flour`, `pistachio nuts`, `potato/tapioca starch flour`, `strong espresso coffee`, `grape tomatoes`, `napa cabbage kimchi`, `lemongrass pork`, `honey-mustard yogurt`, `whole-milk yogurt`, `barley miso`), and `MEAT_CUT_RULES` (4 rows: `ribeye`, `ox`, `cooked ham`, `salmon`).
   - Wired Ruling 15 parentheses handling in `src/lib/search/recipeIngredientIndex.ts` (`splitOutsideParens`) and `src/lib/search/ingredientKeys.ts` (whole-line `lookupExact` first including apostrophe slugs like `tvorog (farmer's cheese)`, else outside text decides, consulting parenthetical glosses only when the outside neither resolves nor is suppressed by a false-compound exclusion).
   - Pinned Ruling 6 part words (`zest`, `peel`, `rind`, `sprigs`, `stick`, `root`, `pods`, `fat`, `bones`, `blood`) and Ruling 17 stale-row + valid-card checks across all static corpus lines in `src/lib/search/__tests__/lineRulingsCorpus.test.ts`.
5. **Step 5 — Drawer index rebuild (Rulings 18 & 22)** ✅ **DONE (`#1137` / `b1cbebed`)**
   - Bundle check verified `src/data/generated/ingredientRecipeIndex.json` is strictly server-only (`0` hits for `rawIngredientName`/`ingredientRecipeIndex` in `.next/static/`; lives only in `.next/server/chunks/`), so the static JSON was regenerated in place via `bun run build:ingredient-recipe-index`.
   - Rewrote `scripts/buildIngredientRecipeIndex.ts` around `getServerRecipes()`, `getIngredientCatalog()`, `buildSlugMatcherForKeys(catalogKeys)`, `buildIngredientKeyResolver()`, `keysForLine()`, and `indexRecipeIdAliases(cuisine, recipe.name)[0]` (lowercase `cuisine`, preserving `rawIngredientName`, `amount`, and `unit`); added `eggs -> chicken_egg` in `src/lib/search/synonyms.ts` and `-leaves -> -leaf` + `INGREDIENT_SYNONYMS` matching in `src/data/ingredientRecipeIndex.ts`. Two consecutive runs produced byte-identical JSON outputs.
   - Measured (`2026-12-08`): JSON `4,705,602 -> 2,260,327` B (`-52.0%`), slugs `1,014 -> 1,002` (`818 -> 766` non-empty), matches `20,378 -> 9,794` (`7,259` kept, `12,100` removed [`2,569` dropped non-card/duplicate plural/space slugs like `egg`/`eggs`/`fresh_eggs`/`onions`/`tomatoes`/`coconut oil`/`ground_beef`; `9,531` old regex over-matches on kept slugs like `oil` `-621`, `salt` `-456`, `lamb` `-407`, `olives` `-329`, `pepper` `-312`, `juice` `-293`, `cold_butter` `-196`], `2,359` added from Step 3 lists, `72` union-only cards, and `40` previously missing static recipes), unique `recipeId`s `1,068 -> 1,109` (`0` `indexRecipeIdAliases` misses; `36/36` `#939` HSCA-restored recipes accounted for: `34` `hsca-*` + `russian-borscht` / `middle-eastern-baba-ghanoush`; `3` single/stub-ingredient recipes unresolved: `Authentic Fasolada` `white beans`, `Haemul Pajeon`, `TOASTED NORI` `nori sheets`), `probeRecipeLineKeys.ts` `unresolved: 236 -> 190` (`-46`, `unit-word: 0`, `generic: 4`, `modifier: 13`, `unruled: 0`, `stale: 0`, `derived: 78`), `vegan 412 -> 412`, `vegetarian 676 -> 676`.
6. **Step 6 — Ratchet allowlist (Ruling 20)** ✅ **DONE**
   - Added `AUDIT_FLAG_ALLOWLIST` (17 rows: 4 intentional `generic`, 13 intentional `modifier`, each with exact `flags`, `keys`, and `basis`) and `auditAllowlistGaps` in `src/lib/search/lineAuditAllowlist.ts` without weakening the independent `lineAudit.ts` witness.
   - Measured over `1,113` static recipes / `2,675` distinct lines (`2026-11-22`): `unit-word: 0`, `generic: 2 -> 4` (white bread flour moved from wrong `white_bread` modifier to `flour`), `modifier: 19 -> 13`, `unruled: 0`, `stale: 0`, `unresolved: 243 -> 236`, `derived: 80 -> 78` (`semolina flour` corrected to non-derived); before/after diet diff `vegan 412 -> 412`, `vegetarian 676 -> 676` (`0` regressions). Updated `scripts/probeRecipeLineKeys.ts`, `corpus.test.ts`, and `lineRulingsCorpus.test.ts`.
7. **Step 7 — New ingredient cards & synonym closure (Rulings 3 & 23)** ✅ **DONE**
   - Read-only occurrence audit over the `190` remaining unresolved raw lines (`187` folded lines) partitioned `>= 3`-recipe lines into new USDA FoodData Central candidates, existing-card synonym gaps, and Ruling 23 exclusions.
   - Added **7** new USDA FoodData Central (`SR Legacy`) ingredient cards with verified proximate composition (`nutritionalProfile.composition`, `fdcId` cited): `hazelnuts` (`170581`) and `sunflower_seeds` (`170562`) in `src/data/ingredients/misc/misc.ts`; `tarragon` (`170937`) in `src/data/ingredients/herbs/freshHerbs.ts`; `soft_tofu` (`172449`) and `tofu` (`172476`) in `src/data/ingredients/proteins/plantBased.ts`; and `mung_beans` (`174257`) and `soybeans` (`174271`) in `src/data/ingredients/proteins/legumes.ts`.
   - Left `galangal`, `pickled_mustard_greens` (zero non-Branded USDA FDC records — Ruling 8 `"mustard greens" -> null` preserved), `white fish` (culinary class, not freshwater *Coregonus*), `bamboo skewers`, and `no taste oil` unresolved per Ruling 23.
   - Wired **Bucket 1 aliases** (`frisee -> endive`, `white beans -> white_haricot_beans`) and all **16 Bucket 2 existing-card synonym/spelling gaps** (`shoyu`, `dry yeast`/`yeast`/`dry active yeast`, `currants`, `arrowroot`, `parmigiano-reggiano`, `large egg`/`whole egg`/`egg for breading`/`raw egg`, `bird eye chilies`/`bird's eye chili`, `agave`, `garni`, `ancho`/`guajillo`/`pasilla chilies`, `soba noodles`, `peppercorns`/`szechwan peppercorns`/`white peppercorns`, `nori`, `bread crumbs`) in `src/lib/search/synonyms.ts`.
   - Regenerated `src/data/generated/ingredientRecipeIndex.json` twice (`SHA-256` byte-identical): `2,260,327 -> 2,301,895` B, canonical slugs `1,002 -> 1,009` (`766 -> 772` non-empty), matches `9,794 -> 9,979` (`+185`), unique `recipeId`s `1,109 -> 1,111` (capturing `Authentic Fasolada` and `TOASTED NORI`; only stub-only `Haemul Pajeon` remains outside, and all `36/36` `#939` HSCA-restored recipes preserved).
   - Measured via `bun scripts/probeRecipeLineKeys.ts` over `1,113` static recipes / `2,675` distinct lines (`2026-12-08`): `unresolved: 190 -> 133` (`-57`), `derived: 78 -> 83`, `unit-word: 0`, `generic: 4`, `modifier: 13`, `unruled: 0`, `stale: 0`, `vegan 412 -> 412`, `vegetarian 676 -> 676` (`0` flips).

*(Process note: non-phase PRs require `bun run verify` and owner review before merge.)*

---

## The 20 Rulings (2026-09-24)

### Derived products (1–4)
1. **Derived attribution:** A product made from `X` with no dedicated card (`"peanut butter"`, `"almond flour"`) is filed under `X` with a new `derived` flag (parallel to `alternative`). *Supersedes `#882`'s `"peanut butter" -> none`.*
2. **Derived heads:** `butter`; `flour`/`meal`/`starch`; `milk`/`cream`/`water`; `oil`/`vinegar`/`extract`/`syrup` (all four groups).
3. **New cards:** Create new ingredient cards only for high-use products, each backed by sourced values (no fabricated nutrition/alchemical defaults).
4. **Stocks, broths, and sauces:** Stocks, broths, and sauces of `X` resolve as a `derived` use of `X`.

### Heads, parts, and cuts (5–8)
5. **Class heads:** Entries such as `parmesan cheese`, `jalapeño pepper`, `semolina flour`, `grape tomatoes` use a curated `(modifier, head)` table. The specific name wins, and a variety word that happens to be another card yields to the head.
6. **Part words:** Resolve to the named ingredient as a plain (required) use: `zest`/`peel`/`rind`; `leaves`/`sprigs`/`stems`/`stalks`; `seeds`/`pods`/`root`/`stick`; **and** `fat`/`bones`/`blood` (e.g., `duck fat` -> `duck`).
7. **Meat cuts without cards:** Resolve to the animal (`ground beef`, `beef chuck` -> `beef`); when a cut card exists, the cut card wins.
8. **False-compound aliases:** Compounds that name a different food (`mustard greens`, `water spinach`, `brown turkey figs`) live in a curated compound-alias table mapping to the real card or `none`. The corpus probe's `modifier` list is the worklist.

### Lists (9–12)
9. **Multi-item lists:** `"X and Y"`, `"&"`, and comma lists attribute every ingredient as a required use.
10. **Exact-name guard:** If the whole line or either side is an exact card name or alias, do **not** split (e.g., `"mixed firm and flaky fish"`).
11. **Separators:** Slash (`/`) denotes **alternatives**; hyphen (`-`) denotes **one compound** (e.g., `"ginger-garlic paste"` -> `derived` use of both `ginger` AND `garlic`).
12. **Counting & ranking:** `recipeCount` counts `required + alternative + derived` uses. Alternative and derived uses are explicitly labeled and ranked **after** required uses.

### Mechanics (13–16)
13. **Plural ordering:** Plural matching ships only **after** Ruling 14 lands (measured impact: `+~40` lines resolve, vs `-7` without Ruling 14). *(Shipped in `#883`.)*
14. **Non-card index slugs:** An index slug that is not a catalog card (`ground_beef`, `chicken_thigh`, `vanilla_bean`) resolves among catalog names in the line instead of dropping the line. *(Shipped in `#883`.)*
15. **Parentheses:** Text outside parentheses decides; the parenthetical gloss is consulted only when the outside names no card.
16. **Equal-length tie-break:** On an equal-length tie, the rightmost (head) name wins (preserves `#882`'s rule). *(Shipped in `#882`.)*

### Governance (17–20)
17. **Typed curated tables with stale-row detection:** Rulings live in curated typed tables under `src/lib/search/`, with one `basis` field per row (like `synonyms.ts`). The corpus test asserts every row points at a real card and is still hit by a real recipe line.
18. **Single resolver for drawer and omnibar:** `scripts/buildIngredientRecipeIndex.ts` must rebuild the drawer's index through the **same** line resolver so the drawer and omnibar agree, preserving raw text, amount, and unit.
19. **Generic cards:** Generic cards (`juice`, `oil`, …) stay heroes over bare lines only; no category roll-up.
20. **Zero-unruled-flag ratchet:** Every flagged line in the corpus audit must either be fixed or carried in a ruled allowlist with an explicit `basis`; any unruled flag fails CI (`= 0`).

---

## Step 3 / 5 / 7 Rulings (2026-12-08)

**Provenance:** Owner approved 2026-12-08 ("approve 3/5/7 as written") after the post-lint-burndown planning session. Numbered 21–23 to continue the 2026-09-24 list; they refine Rulings 3, 9–11, and 18 and do not override them.

### 21. List vs. prep-note disambiguation (Step 3)

Applies to `,`, `" and "`, and `" & "` outside parentheses, **after** the Ruling 10 exact-name guard (whole line or a side that is an exact card/alias does not split) and Ruling 11 separators (`/` alternatives, `-` compound).

1. **Every piece must resolve.** Cut the line into segments. It counts as a multi-item list (Ruling 9: every item a required use) only if **every** ingredient segment resolves to at least one catalog card or alias key through the same shared line resolver the omnibar uses. Otherwise the line is one ingredient and keeps today's resolution.
2. **Trailing prep notes are dropped first.** A trailing segment is a prep note, not an ingredient, when it resolves to no card (`"garlic, minced"`, `"onion, cut into rings"`, `"tomatoes, peeled and seeded"`) **or** it starts with a prep word from a short curated stoplist (`minced`, `chopped`, `diced`, `sliced`, `grated`, `crushed`, `softened`, `melted`, `cut`, `peeled`, `juiced`, `marinated`, `to taste`, …). The stoplist is only a tie-breaker. It exists for prep notes that mention another food (`"chicken, marinated in yogurt"` -> `chicken` only).
3. **`fresh` / `dried` are modifiers, not prep markers.** They do not mark a segment as a prep note (`"salt, fresh thyme"` is a two-item list), because they lead real ingredient names.
4. **No partial splits.** If a leading or middle segment fails to resolve (`"thyme, xyz, rosemary"`), the line does not split.
5. **Stoplist governance.** The stoplist is a typed curated table under `src/lib/search/` with a `basis` per row, covered by the Ruling 17 stale-row check.

**Required fixtures:** `"thyme, rosemary"` -> 2; `"garlic, minced"` -> 1; `"onion, cut into rings"` -> 1; `"chicken, marinated in yogurt"` -> 1 (`chicken`); `"salt, fresh thyme"` -> 2; `"thyme, rosemary, chopped"` -> 2; `"mixed firm and flaky fish"` -> no split (Ruling 10).

**Merge gate:** before/after `scripts/probeRecipeLineKeys.ts` over the `1,113`-recipe / `2,675`-line static corpus must show `unruled: 0`, `stale: 0`, and zero diet regressions (`vegan 412`, `vegetarian 676` unchanged, or every change explicitly listed and justified). Report the `unresolved` and per-hero `recipeCount` deltas in the PR body.

### 22. Drawer index rebuild architecture (Step 5)

1. **Order.** Do not run `scripts/buildIngredientRecipeIndex.ts` until Step 3 is merged. Then rebuild through the same line resolver (Ruling 18), keeping raw text, amount, and unit.
2. **Regenerate by default; retire only on evidence.** First check the bundle: is `src/data/generated/ingredientRecipeIndex.json` (importers today: `src/data/ingredientRecipeIndex.ts`, `src/lib/recipes/recipeIdentity.ts`) reachable from any `"use client"` module or present in a client chunk of `bun run build`? If **yes**, retire the static JSON for a cached server/API lookup. If **no** (server-only), regenerate it in place. Do not build an API replacement without that proof.
3. **Authoritative recipe set.** Use the same static corpus `scripts/probeRecipeLineKeys.ts` measures (`1,113` recipes). The rebuild must keep the `36` HSCA-restored recipes added surgically in `#900` / `#921`. If any is missing, stop and report.
4. **Canonical ID form.** Emit the ID form the committed JSON and its consumers already use. Changing ID forms is out of scope for this rebuild.
5. **Diff discipline.** The PR must report matches removed and added and the slug count before and after. Every removal must trace to a ruling (most to Ruling 21), not to drift. The 2026-10-03 blind regeneration (`-1,697` / `+220` matches, slugs `1,014 -> 945`) is the failure mode to avoid.

### 23. New ingredient card threshold & sourcing (Step 7)

1. **Count first.** After Steps 3 and 5, count how many of the still-unresolved lines (`236` before Step 3) name a food that appears in `>= 3` distinct static recipes. Record that number before writing any card.
2. **Threshold.** Only foods at `>= 3` static-recipe occurrences get a new card. Below-threshold lines stay unresolved and remain tracked by the Ruling 20 ratchet. That is acceptable, not debt.
3. **Sourcing.** Card nutrition values come from USDA FoodData Central with the FDC ID cited per card, the same standard as Butcher Shop and Baking Lab. No fabricated nutrition or alchemical defaults (Ruling 3). A food with no defensible FDC record does not get a card.
