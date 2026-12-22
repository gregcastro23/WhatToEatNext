<session_handoff version="5.66.0" date="2026-12-22" engine="alchm-crucible">

  <metadata>
    <repository>/Users/cookingwithcastro/alchm-work/WhatToEatNext-master/crucible-v1-rollout</repository>
    <base_branch commit="7936f007408645cbaf27a596958f460a8ba3cecb">crucible/crucible-v1-rollout</base_branch>
    <baseline_seal sha256="221cfb07b522893e7a26638f14079405ffaaa8af89130a4fb1607aa2a7bd38e4" health="34" />
    <hardware_profile>Apple Silicon / 16 GB Unified Memory</hardware_profile>
    <runtime_policy>Bun-strict (bun run ..., bunx ..., bun --bun run dev). Never invoke npm or npx. Ports monitored: 3000 5173 5175 8080 8899.</runtime_policy>
  </metadata>

  <boot_sequence mandatory="true">
    <step order="1" name="process_hygiene">
      In the SHARED checkout (`/Users/cookingwithcastro/Desktop/WhatToEatNext-master`, cleaned of iCloud ghosts, on `master` synced to `origin/master` via `bun install --frozen-lockfile` on `2026-12-16`), before touching anything, inspect listeners (`lsof -ti:3000 -ti:5175`, noting exit `1` means no listener, not a failure) independently of `git status -sb`, `git reflog -5`, and `git worktree list`. Other tools and sessions (Codex, Antigravity, IDE, Claude) may work concurrently and iCloud Drive may resurrect historical deleted blobs onto `~/Desktop`: treat any dirty file, running dev server, or branch you did not create as someone else's (or verify exact blob/size parity against git history before cleaning), and do not reset, clean, switch, stage, or fast-forward the shared checkout blindly. Verify swap load (`~/.gemini/config/skills/process-hygiene/scripts/cleanup-servers.sh --dry-run`) before heavy lint/verify runs on 16 GB RAM.
    </step>
    <step order="2" name="own_worktree">
      Cut new feature/fix work cleanly in a branch or isolated worktree off `origin/master`. For isolated worktrees OUTSIDE `~/Desktop` (iCloud) and outside `.claude/` or `.worktrees/` (Jest ignores those): `mkdir -p ~/wten-work &amp;&amp; git fetch origin master &amp;&amp; git worktree add ~/wten-work/&lt;name&gt; -b &lt;branch&gt; origin/master`, symlink `node_modules` (`[ -e node_modules ] || ln -s /Users/cookingwithcastro/Desktop/WhatToEatNext-master/node_modules node_modules`), and copy the three git-ignored `.husky/_/` files (`h`, `.gitignore`, `pre-commit`) so the `pre-commit` hook runs. IMPORTANT: dependency-update worktrees that run `bun install` MUST NOT symlink `node_modules` to `/Users/cookingwithcastro/Desktop/WhatToEatNext-master/node_modules` — let them install their own real `node_modules`. Use `git -C &lt;worktree&gt;` or absolute paths in shell commands.
    </step>
    <step order="3" name="branch_first_rule">
      NEVER commit directly to `master` or run `git push origin master`. GitHub ruleset `GH013` requires status checks via PR (`Verify`, `Build`, `Test`, `rust`). Stage by explicit path (or verify `git status` shows only intended files before staging); `bun run check:untracked` fails if untracked `.ts`/`.tsx` files exist under `src/` or `scripts/`. Paths containing `[brackets]` or `(parens)` need literal pathspecs: `git add -- ':(literal)src/app/recipes/[recipeId]/page.tsx'`.
    </step>
    <step order="4" name="no_reaudit_rule">
      Do NOT re-audit, re-seed, or re-test items recorded inside `&lt;completed_state&gt;` unless directly broken by new work. Treat them as validated baseline truth.
    </step>
    <step order="5" name="cleanup_when_it_lands">
      When a PR merges: remove any temporary worktree (`unlink &lt;worktree&gt;/node_modules` first without trailing slash, then `git worktree remove &lt;worktree&gt;`), delete the merged local branch (`git branch -D &lt;branch&gt;`), and leave unrelated active worktrees untouched (`~/.codex/worktrees/*`, `.claude/worktrees/*`). Never delete a remote branch with `git push --delete` (triggers slow pre-push verify); use `gh api -X DELETE repos/gregcastro23/WhatToEatNext/git/refs/heads/&lt;branch&gt;` if GitHub did not auto-delete on merge (or `TOKEN=$(gh auth token)` + `curl -sS` with full TLS verification — never print `$TOKEN`, never `-k`/`--insecure` — if `gh` CLI hits sandbox proxy `x509` errors). If both API paths fail TLS verification, do not bypass it: piggyback the deletion on the next push from a CLEAN worktree (`git push origin "${SHA}:refs/heads/${BR}" :refs/heads/&lt;merged-branch&gt;`), which runs `verify` once for both refs.
    </step>
  </boot_sequence>

  <hard_invariants>
    <invariant id="static_ratchets" mandatory="true" tscErrors="0" eslintErrors="0" eslintWarnings="0" asAnyProduction="0" asUnknownAsProduction="58" singleAsProduction="1821" nonNullBangProduction="256" bareJsonCastsProduction="50" unvalidatedRequestBodies="1" deadModules="1219" untrackedSourceFiles="0">
      Committed baseline .alchm/baselines/crucible-baseline.json is machine-owned truth (seal 221cfb07b522893e...). Never hand-edit it; lock improvements exclusively via alchm crucible ratchet.
      Live baseline snapshot: health=34/100, tscErrors=0, eslintErrors=0, eslintWarnings=0, asAnyProd=0, asUnknownAsProd=58, singleAsProd=1821, nonNullBangProd=256, bareJsonProd=50, unvalidatedReqBodies=1, deadModules=1219, untrackedSource=0.
    </invariant>
    <invariant id="database_migrations" mandatory="true">
      Deployment runners (`scripts/migrate.ts` and `backend/scripts/run_init_migrations.py`) read `database/init/*.sql` exclusively (the unused `src/lib/database/migrations/` mirror was retired in `#1032`), sorting by integer prefix `(int(prefix), filename)` and tracking applied filenames in `_migrations`. Historical shared prefixes `100` (`100-search-zero-result-gaps.sql`, `100-viewer-session-tracking.sql`) and `101` (`101-cosmic-generation-operations.sql`, `101-traffic-indexes-and-retention.sql`) are already applied on Railway Postgres (`117` total applied migrations through `110`: `108-telemetry-and-feed-retention.sql` applied at `2026-11-27T17:47:12.408Z`, `109-free-recipe-reservation.sql` merged in `#1106` `785620a9` and verified applied at `2026-12-06T19:56:35.715Z`, and `110-physics-model-version.sql` merged in `#1147` `6dc88457` and verified applied on production Railway Postgres at `2026-12-09T17:35:44.215Z` with nullable `physics_model_version VARCHAR(16)` live on `alchemical_constitutions` and `user_profiles`) and MUST NEVER be renamed . `111-unlock-restaurant-creator-one-time.sql` (`#1165` `17764887`) is applied too: the public storefront shows its effect. `112-user-purchases-unique-transaction-group.sql` (`#1175` `64ea3f5e`) is applied on production Railway Postgres (`2026-12-16T17:44:47.692Z`, `uq_user_purchases_transaction_group` live on `user_purchases`). `113-esms-shop-orders.sql` (`#1185` `e2656abe`) is applied on production Railway Postgres (`2026-12-22T14:46:10.196Z`, `public.esms_shop_orders` live). **The next free prefix is `114`.** `backend/tests/test_migration_names.py` (`UNIQUE_PREFIX_FLOOR = 105`) enforces unique prefixes `&gt;= 105` and verifies `database/init/` is the sole migration directory (`23/23` Python migration name/runner tests).
    </invariant>
    <invariant id="birth_instant_and_zodiac_contract" mandatory="true">
      Always treat `&lt;input type="datetime-local"&gt;` birth inputs as birthplace wall-clock time via `wallClockInputToIso` / `isoWallClockToDatetimeLocal` (`src/utils/astrology/ianaZone.ts` / `birthTimezone.ts`); NEVER convert naive inputs through `new Date(raw).toISOString()` or `Intl.DateTimeFormat().resolvedOptions().timeZone`. Resolve coordinates-derived IANA zones (`resolveBirthZone`) and `utcInstant` (`enrichBirthDataWithInstant`), refuse fabricated Fallback NY (`40.7498, -73.7976`) and `(0, 0)` pins (`422`), query the ephemeris at `utcInstant ?? dateTime`, evaluate `isSectDiurnalForBirth` against full `birthData` (wall clock), normalize case-variant `ZodiacSignType` keys via `lookupZodiacElement` (`src/utils/planetaryAlchemyMapping.ts`), and persist both `natal_positions` and migration 76 temporal columns (`birth_local_wall_time`, `birth_true_utc_instant`, `birth_timezone`, `birth_timezone_basis`, `birth_instant_migrated_at`) via `userDatabase.updateUserProfile`. Keep ESMS quantities (`Spirit`, `Essence`, `Matter`, `Substance`) strictly orthogonal to classical elements (`Fire`, `Water`, `Earth`, `Air`).
    </invariant>
    <invariant id="client_bundle_isolation" mandatory="true">
      Never import full static ingredient catalogs, USDA portion tables, or server database modules into `"use client"` components, and prefer pure runtime wire parsers (`src/lib/api/parsers/*`) over eager `zod` schemas on budgeted client page chunks (PR `#1146` upgraded `zod` to `4.6.7`, added `{ test: /[\\/]node_modules[\\/]zod[\\/]/, sideEffects: false }` in `next.config.js`, and reclaimed `-20 to -22 kB` page-only JS across `/` `190.0 / 220 kB` and `/recipe-builder` `170.0 / 200 kB`). Enforce all `18` route bundle ceilings in `scripts/check-route-sizes.cjs` (including `/kitchen-lab/butcher`, `/kitchen-lab/sauces`, `/kitchen-lab/simulator`, and `/sauces`). Keep `@/lib/spacetime/generated` lazy-loaded inside `SpacetimeContext.tsx` and `LiveTransitsClient.tsx` behind `next/dynamic` (`ssr: false`) to preserve the `~20–27 kB` route-budget headroom gained in `#1127`.
    </invariant>
    <invariant id="wire_parser_rules">
      When adding or updating `readJson(res, parseX)` / `safeReadJson(res, fallback, parseX)` wire parsers: mirror optionality from the producing route/service and cite `file:line`; preserve unmodeled pass-through keys when the host forwards or exports objects whole; keep early `!res.ok` checks ahead of parsing and use never-throwing parsers for side-effecting POSTs; throw if rows arrived and all were malformed; forbid `as`, `!`, and `any`; validate against `JSON.parse("null")`, non-finite `1e999`, real producer shapes, and mutation tests (`*.guards.test.ts`).
    </invariant>
    <invariant id="hooks_push_and_gates" mandatory="true">
      `pre-commit` runs `next typegen` + `tsc` (`bun run typecheck`) + `lint:changed`. `pre-push` runs `bun run verify` (`verify:static` + full Jest suite; ~15-20 min under load) and does NOT run `next build`: run `bun run build` (and `scripts/check-route-sizes.cjs`) yourself before opening a code PR (docs-only PRs need no build; state so in the PR body). Never use `SKIP_VERIFY` unless full `bun run verify` has already passed cleanly on that exact committed tree (`FAST_PUSH=1` skips duplicate verification). Push with SSH keepalive (`CI=true GIT_SSH_COMMAND='ssh -o ServerAliveInterval=15 -o ServerAliveCountMax=40 -o TCPKeepAlive=yes' git push origin "${SHA}:refs/heads/${BR}"`) and verify `gh api repos/gregcastro23/WhatToEatNext/git/ref/heads/&lt;branch&gt; --jq .object.sha`. Note that `scripts/checkLintDebt.ts` enforces `WATCHDOG_MS = 480_000` (8 min): on 16 GB RAM under heavy swap, avoid running concurrent browsers/builds/dev servers during `lint:debt` or `verify`. When running `railway run --service Postgres` scripts from an isolated worktree, invoke `railway run` from `/Users/cookingwithcastro/Desktop/WhatToEatNext-master` (where `~/.railway/config.json` binds the project link) and `cd` into the worktree inside the subshell.
    </invariant>
    <invariant id="helper_agents_and_review">
      Keep helper subagents focused (disjoint file lists, explicit worktree paths), verify counts from direct command output, and run an adversarial check before pushing code changes. Preserve the first commit subject cleanly so squash merges match intent.
    </invariant>
    <invariant id="circuit_breaker_and_reconciler">
      All live SpacetimeDB reads must route through `spacetimeCircuitBreaker.ts` with half-open recovery support. All cosmic generation reconcilers must use `FOR UPDATE SKIP LOCKED` and verify matching `token_transactions` debit legs before refunding.
    </invariant>
    <invariant id="hermetic_cauldron_fidelity">
      Hermetic Cauldron operations must honor autogenous saturation ceilings ($P_{autogenous}(T) = P_{air}(T) + p_{sat}(T)$), headspace saturation convergence, dome reflux ratios, and continuous Arrhenius transformation kinetics across all 7 operations (*Opus Culinaris*).
    </invariant>
    <invariant id="no_credential_forgery" mandatory="true">
      NEVER read `JWT_SECRET` (or any session/signing secret) and NEVER mint, sign, or forge a user or admin JWT or session cookie against production or staging, even to "just verify" an admin route. This was breached once on `2026-11-24` (a 60-second admin JWT for `&lt;operator-email&gt;` was signed locally with the production `JWT_SECRET` and used against `/api/admin/*`; no external exposure, token long expired, operator informed and ruled it forbidden). If an authenticated page or admin API needs checking, ASK the operator to load it. Sanctioned machine paths only: the documented `INTERNAL_API_SECRET` bearer that Railway crons use (`POST /api/admin/digest?dryRun=true`), read-only DB queries via `railway run --service Postgres`, and public endpoints. Do not run `vercel env pull` for the full production environment; fetch only the single variable a check needs, into a temp file that is deleted in the same command.
    </invariant>
  </hard_invariants>

  <completed_state do_not_reaudit="true">
    <cold_archive path=".alchm/history/completed-tracks.xml" track_count="67" sha256="767628e37e599e7f119a4bc1cafdc0c8505b5391d93bfa1518ff1d42d28de0c2" />
    <track id="81" name="100 Canonical Staple Recipes, Guided Pan-First Cooking Simulator &amp; 15 Staple Ingredient Cards (#1179 034c0b44, #1180 c1a261d7, #1181 42696a35) (v5.63)">
      <item>`#1179` (`034c0b44`, merged `2026-12-19T23:23:46Z`): authored `100` canonical everyday staple recipes across `13` `src/data/cuisines/*.ts` modules (including `Sesame Chicken` `chinese-dinner-all-sesame-chicken`, `Pork Carnitas Tacos` `mexican-dinner-all-pork-carnitas-tacos`, and NFKD-transliterated `Chicken Pho (Phở Gà)` `vietnamese-lunch-all-chicken-pho-pho-ga` via diacritic transliteration in `src/utils/recipe/recipeStandardization.ts`), retained `KEPT_AROMATICS` (`garlic`, `onion`, `yellow onion`) in `src/lib/search/recipeSimilar.ts`, and synchronized all derived recipe catalogs (`getServerRecipes()`: `1,113 -&gt; 1,213`; public non-HSCA: `578 -&gt; 678`; `backend/alchm_kitchen/data/json/recipes.json`: `1,110 -&gt; 1,210`; `database/artifacts/verified-recipe-catalog-snapshot.json`: `1,112 -&gt; 1,213`; `hsca.ts` / `recipes_database.json` untouched at `568`).</item>
      <item>`#1180` (`c1a261d7`, merged `2026-12-19T23:24:14Z`): shipped the Guided Pan-First Cooking Simulator &amp; Live Recipe-Forking Engine at `/kitchen-lab/simulator` (`src/lib/cooking/simulator/**`, `src/app/(alchm)/kitchen-lab/simulator/**`) operating over all `1,213` canonical recipes with stage-aware fat/aromatic/bridge prompts, reversible method &amp; ingredient/exclusion mutations, MMR-diversified Dish Fork Cards, live Elemental/ESMS/Kalchm/Monica &amp; macro telemetry, cross-app deep links (`/kitchen-lab`, `/cooking-methods`, `/cooking-methods/[method]?method=...`, `/ingredients/[slug]?ingredient=...`, two-way `/recipe-builder` handoff), a strict server-only corpus boundary (`corpusServer.ts` + `methodCatalogBuilder.ts` excluded from the client barrel), fork-precision tuning (`isComponent` across `103` standalone sub-recipes, Laplace coverage prior `4.5`, direct-pan leavened-dough &amp; cold-assembly guards), and locked the `18`th route budget in `scripts/check-route-sizes.cjs` + `scripts/lib/__tests__/routeSizes.test.ts` (`/kitchen-lab/simulator`: `25 kB` own / `145 kB` page-only / `735 kB` w/ layouts max).</item>
      <item>`#1181` (`42696a35`, merged `2026-12-19T23:52:29Z`): added `15` dedicated canonical staple ingredient cards in `src/data/ingredients/misc/misc.ts` (`penne`, `fettuccine`, `ziti`, `linguine`, `jumbo_pasta_shells`, `flour_tortillas`, `english_muffins`, `bagels`, `rye_bread`, `swiss_cheese`, `gelatin`, `lager_beer`, `sweetened_condensed_milk`, `thai_yellow_curry_paste`, `enchilada_sauce`), upgraded `20` PR `#1179` recipes across `src/data/cuisines/{italian,mexican,american,thai}.ts` (`20/20` `matchRate=1.00`) with deterministic metric re-stamping, added `isDryPastryForWetVessel` (`src/lib/cooking/simulator/{roleClassifier,scoring}.ts`) so wet-vessel roux starts (`simmering`, `boiling`, `poaching`, `steaming`) exclude bake-only cookies/breads while keeping mother/pan sauces (`Velouté`), and updated baselines (`allIngredients`: `926 -&gt; 941`; union catalog `getIngredientCatalog()`: `1,009 -&gt; 1,024`; `ingredientRecipeIndex.json`: `791/1,024` matched; `scripts/fixtures/snapshot-witness-baseline.json`: `totalIngredients: 1,148 -&gt; 1,163`, `misc: 477 -&gt; 492`; `src/lib/search/__tests__/intentCorpus.test.ts`: vegetarian `697 -&gt; 696`, vegan `414`; Jest `989` passed suites / `12,735` passed tests; `18/18` budgeted routes passing with `/kitchen-lab/simulator` at `17.2 / 130.0 / 711.0 kB`).</item>
    </track>
    <track id="82" name="Persisted Nonced Shop Burn Orders (Migration 113), ESLint 8.76 Blockers &amp; Dependency Group Bumps (#1183 aaf111af, #1185 e2656abe, #1186 5d8d0d54) (v5.64)">
      <item>`#1183` (`aaf111af`, merged `2026-12-22T14:16:05Z`): Dependabot bump `actions/upload-pages-artifact` `5.0.0 -&gt; 5.0.1`.</item>
      <item>`#1185` (`e2656abe`, merged `2026-12-22T14:45:43Z`): closed all three remaining `#1161` shop burn/order residuals via Migration `113` (`database/init/113-esms-shop-orders.sql`, verified applied on production Railway Postgres at `2026-12-22T14:46:10.196Z` with `public.esms_shop_orders` live), `src/lib/economy/shopOrderStore.ts`, and `src/app/api/economy/shop/purchase/purchaseOrders.ts` (128-bit CSPRNG nonced one-time `orderId`s preventing griefing, immutable `(wallet_address, cost_*)` snapshots per order, persisted `mismatch` verdicts &amp; `&gt;24h` stale `expired` cleanup with zero repeat RPC searches); cleared 5 `@typescript-eslint/*` `8.76.0` blockers (`MealRowCard.tsx`, `planetaryFoodAssociations.ts`, `runtimeOrigin.ts`, `lineGrams.ts`, `apiResponses.ts`) and ratcheted `.lint-debt-baseline.json` (`casts: 72 -&gt; 71`, `prod casts: 52 -&gt; 51`, `assertionSites: 2296 -&gt; 2292`, `single: 2224 -&gt; 2221`, `prod assertionSites: 1752 -&gt; 1748`).</item>
      <item>`#1186` (`5d8d0d54`, merged `2026-12-22T15:13:36Z`): Dependabot `all-bun-dependencies` group bump across 27 packages (`CI` and `Monica Integrity` green on `master` `5d8d0d54`).</item>
    </track>
    <track id="83" name="/cuisines &amp; /shop Live Hydration Sweep, CosmicVoidBackground Determinism, Landmark Cleanup &amp; Debt Ratchet (fix/cuisines-shop-hydration-and-landmarks) (v5.65)">
      <item>Completed live &amp; mid-stream headless Chrome CDP hydration sweep on `https://alchm.kitchen` (`2026-12-22`, post-`#1177`–`#1186`): `0/20` cold/warm live loads (`10` `/cuisines`, `10` `/shop`) and `0/16` delayed `$RC`/`$RV` streaming replays (up to `rv=2000ms` with live API proxying and pre-document `reportError`/`console.error`/`window.error` traps) produced React `#418`.</item>
      <item>Eliminated render-time `Math.random()` in `src/components/ui/alchm/CosmicVoidBackground.tsx` (hoisted `OPACITY_MAP`, deterministic `STARS` durations, and `getColor` to module scope), removed duplicate nested `&lt;main&gt;` landmarks on `/cuisines` (`src/app/cuisines/CuisinesPageClient.tsx`) and `/cuisines/[slug]` (`src/app/cuisines/[slug]/page.tsx`), removed `2` `as` casts and `1` non-null `!` assertion (`cuisines/[slug]/page.tsx`, `CuisineBrowseGrid.tsx`, `LocalCuisineGroups.tsx`), added `2` regression suites (`CosmicVoidBackground.test.tsx`, `CuisinesPageClient.test.tsx`), and ratcheted `.lint-debt-baseline.json` (`assertionSites: 2292 -&gt; 2290`, `single: 2221 -&gt; 2219`, `production: 1748 -&gt; 1746`, `nonNull: 529 -&gt; 528`, `declined: 4409 -&gt; 4408`).</item>
      <item>Re-ran read-only `scripts/checkNoNewClonedCharts.ts` against production Postgres (`2026-12-22`): `5,705` agents, `72` carrying a chart, exact `8` ancients still sharing fallback chart `9ff3fb8b583b…` (`monica_full_chart=-0.015366`), `0` new clones.</item>
    </track>
  </completed_state>

  <next_horizon_backlog priority_ordered="true">
    <objective priority="P1" id="alchemy_production_consolidation">
      <title>Approve Alchemy Base Sepolia Enablement &amp; Production BSO Env Sync (Operator Action)</title>
      <context>
        WTEN `chore/alchemy-omnichain-parity` synced `ALCHEMY_API_KEY` and `ALCHEMY_GAS_POLICY_ID_TESTNET` (`62928432-e213-43f3-a236-bcf7fcb2bcfc`) to `.env.local` and Vercel `alchm-kitchen-pro` Preview/Development only. Live probing of `Alchm.kitchen` (`adsumiduas079tum`) returned `403: BASE_SEPOLIA is not enabled for this app` (and `403` for `BASE_MAINNET`), so Production currently stays on `WTEN Base Sepolia - Prod V2` via explicit `BASE_SEPOLIA_RPC_URL` override.
      </context>
      <deliverables>
        <item>Enable `BASE_SEPOLIA` on `https://dashboard.alchemy.com/apps/adsumiduas079tum/networks` before converging `BASE_SEPOLIA_RPC_URL` off `WTEN Base Sepolia - Prod V2`.</item>
        <item>Add WTEN operator EOA (`0x8a332B96232f443931cc423DaC86403a6c752475`) to Gas Manager policy `62928432-e213-43f3-a236-bcf7fcb2bcfc`'s `senderAllowlist` (currently only ASOL's `0x0e5abBe92E72013BFf9E09f7A8D9F9dc6db7a7e4`), or provision a dedicated WTEN policy.</item>
        <item>Explicitly approve and add `ALCHEMY_API_KEY` (standard App RPC key, NOT `ALCHEMY_ACCESS_TOKEN`) and `ALCHEMY_GAS_POLICY_ID_TESTNET` to Vercel Production (`alchm-kitchen-pro`), and decide whether to keep or retire Production `BASE_SEPOLIA_RPC_URL` (`WTEN Base Sepolia - Prod V2`).</item>
      </deliverables>
    </objective>

    <objective priority="P1" id="upstash_fixed_plan_limit">
      <title>Upgrade or Reset Upstash Redis Fixed Plan Quota (Operator Action)</title>
      <context>
        Live production `https://alchm.kitchen/api/health` (rechecked `2026-12-22T15:24:54Z`, still `"memory"`) reports `"services.cache": "memory"` because Upstash Redis returns `ERR This database has reached current Fixed plan limits`. The app degrades cleanly with zero crashes or log spam via the 5-minute quota circuit breaker, bounded warm-instance fallback cache, `128 KB` write guard, and default-off catalog/asset warmers (no code change needed).
      </context>
      <deliverables>
        <item>Upgrade or enable auto-upgrade on the Upstash Fixed-plan database in Upstash Console — the circuit breaker recovers automatically within 5 minutes without a redeploy.</item>
      </deliverables>
    </objective>

    <objective priority="P1" id="rotate_railway_api_token">
      <title>Rotate RAILWAY_API_TOKEN (Operator Action) &amp; Confirm Resource Usage Panel</title>
      <context>
        `#1078` unmasked the real failure: Railway answers `Not Authorized` to `usage` and `estimatedUsage` for the production `RAILWAY_API_TOKEN` (reproduced `2026-11-25`). The operator is replacing it with a Railway account or team API token. Do not use the `RAILWAY_TOKEN` project token. **Parked by operator choice (`2026-12-08`):** do not prompt for rotation until the operator raises it again.
      </context>
      <deliverables>
        <item>Operator sets the new token as `RAILWAY_API_TOKEN` in Vercel Production and redeploys. Then ASK the operator to load `/admin/dashboard` and confirm Resource Usage shows real month-to-date numbers (or a new, different failure reason). If it still says `Not Authorized`, the token is the wrong kind or lacks access to project `29768485-d0da-48ab-aedf-5cbc142e0f3f`. Do not verify with a forged session (see `no_credential_forgery`).</item>
      </deliverables>
    </objective>

    <objective priority="P1" id="verify_debit_refusals_card_live">
      <title>Operator Confirms DebitRefusalsCard Renders on /admin/agents (#1074)</title>
      <context>
        `#1074` shipped the card and production has served `d6686c88` since `2026-11-24`. Its table currently holds `7,149` refusals across `424` active hourly buckets (`2026-12-16`). Nobody has yet seen the card render in a browser, and the API response shape was not validated against `DebitRefusalResponseSchema` in production.
      </context>
      <deliverables>
        <item>ASK the operator to open `/admin/agents` and confirm `Sync-Debit 402 Refusal Reasons` renders (`live: true`, window toggle `24h`/`7d`/`30d`, hourly chart, `Basis` footer). If it errors, capture the browser console and the `GET /api/admin/debit-refusals?hours=168` response from the operator, then fix.</item>
      </deliverables>
    </objective>

    <objective priority="P2" id="unblocked_esms_hygiene_and_debt">
      <title>Continue Static-Debt Burndown (.lint-debt-baseline.json)</title>
      <context>
        `no-useless-assignment`, `no-unsafe-assignment`, `no-unsafe-call`, `no-unsafe-return`, `no-unsafe-argument`, `no-unsafe-member-access`, and `no-explicit-any` are now all `0` and enforced as ESLint `"error"` rules. The remaining tracked static debt is `no-unnecessary-condition: 361` (all of `trackedTotal: 361` after `#1174`–`#1175`) and needs no operator rulings. Operator ruling (`2026-12-08`): burn down the long tail opportunistically, in small batches, when a session already touches those files. Do not spend dedicated sessions on it.
      </context>
      <deliverables>
        <item>Continue burning down `.lint-debt-baseline.json` (`trackedTotal: 361`, `casts: 71` with `asAny: 0` / `production: 51` across all of `src/`, `no-unsafe-assignment: 0`, `no-unsafe-call: 0`, `no-unsafe-return: 0`, `no-unsafe-argument: 0`, `no-unsafe-member-access: 0`, `no-explicit-any: 0`, `no-unnecessary-condition: 361`, `assertionSites: 2290`, `nonNull: 528`, `preferNullishCoalescing: 228`, `looseOptionality: 133`, `declined: 4408` / `no-void: 313`) and lock improvements with `bun run lint:debt:ratchet`.</item>
      </deliverables>
    </objective>

    <objective priority="P2" id="admin_audit_open_findings">
      <title>Admin Audit Findings Still Open (Awaiting Operator Browser Checks / Decisions)</title>
      <context>
        `#1067`–`#1072` and `#1078` closed the instrumentation and schema gaps; three follow-ups remain open for targeted operator verification or policy decisions.
      </context>
      <deliverables>
        <item>Cold-start `loadPublication()` timing &amp; table retention (`#1068` + `#1088`): `page_views` sits at `2,817` live rows (`2026-12-22`; no index migration needed yet; `113` is taken since `#1185`, so number the next one `114`). `feed_events` is bounded to `60d` alongside `synthetic_probe_results` (`14d`), `system_metrics` (`14d`), `system_health_snapshots` (`30d`), and `webhook_events` (`30d`); `token_transactions` remains intentionally immutable.</item>
        <item>`cron:chain-reconcile` incident of `2026-12-04` (see track `46`): continuously `success` since `2026-12-04T16:45Z` (latest run `success`, `1,230 ms` at `2026-12-11T04:45:49Z`). ASK the operator what restored it (an on-chain `MINTER_ROLE` grant or the `#1098` deploy) and whether alert emails arrived.</item>
        <item>Railway resource metering (`#1067` + `#1078`): tracked in `rotate_railway_api_token` (parked by operator `2026-12-08`); close once real numbers appear on `/admin/dashboard`.</item>
        <item>`/admin` vs `/admin/mcp` PA telemetry (`#1071`): Load `/admin/mcp` in prod and inspect `fallbackReason` (`http_404` =&gt; update `PLANETARY_AGENTS_API_URL` to `https://api.agents.alchm.kitchen`; `http_401` =&gt; `INTERNAL_API_SECRET` drifted vs ASOL; `pa_reported_no_calls` =&gt; reachable with `0` calls in window).</item>
      </deliverables>
    </objective>

    <objective priority="P2" id="agent_ancient_clones_and_snapshot_cleanup">
      <title>Resolve Remaining 8 Ancient Fallback Charts</title>
      <context>
        Following `#1064` (Carl Jung &amp; Frida Kahlo resolved, `10 -&gt; 8`), only `8` ancients (`Alexander the Great`, `Archimedes`, `Aristotle`, `Herodotus`, `Homer`, `Julius Caesar`, `Marcus Tullius Cicero`, `Plato`) still share one fallback chart (`monica_full_chart = 0.011100`). Redundant post-migration snapshots (`monica_preconstruction_20261123_015453` plus `119` older tables) were dropped on `2026-11-27` and nightly cleanup is capped at `7d` in `scripts/backfillMonicaPerConstruction.ts`, preserving `monica_preconstruction_20260722_160100` indefinitely.
      </context>
      <deliverables>
        <item>If Planetary Agents supplies distinct charts (or reclassifies non-chartable ancients), `POST /api/internal/agent-sync` will auto-recompute `full-chart` Monica; follow up by re-running `scripts/measureThreeOpenNumbers.ts` and updating `KNOWN_GROUPS` (`scripts/checkNoNewClonedCharts.ts`) + `MONICA_POPULATION_SCALE['full-chart']` (`src/lib/sacred-7-stats.ts`).</item>
      </deliverables>
    </objective>

    <objective priority="P3" id="kitchen_lab_followups">
      <title>Kitchen Labs &amp; Small Front-End Leftovers</title>
      <context>
        `#1175` fixed `/cooking-methods` `375 px` &amp; header `"Sign in"` `320 px` overflows, `/ingredients` stuck `"Resolving"` Amazon batch lookup, signed-out `/shop` `[getDatabaseUserFromRequest]` error noise, Butcher Lab short loin USDA cutting-test shares, and `HistoricalStatsService` `127.0.0.1:8000` fallback. `#1177` closed all seven clock-driven prebuilt first-render `#418` mismatches, and `fix/unlinked-claim-expiration-and-hydration` deferred returning-visitor `localStorage` first-render reads on `/menu-planner` and `/recipes/[recipeId]`. One hydration follow-up remains.
      </context>
      <deliverables>
        <item>Rare live-only `#418` (`args[]=HTML`): seen twice in ~130 live loads on `2026-12-16` on `/cuisines` and `/shop`, and never in `430 + 960` local loads. On `2026-12-22` (post-`#1186`), `0/20` live cold/warm Chrome loads and `0/16` delayed `$RC`/`$RV` streaming replays reproduced `#418`; `CosmicVoidBackground` render-time `Math.random()` and duplicate `/cuisines` `&lt;main&gt;` landmarks were also fixed. Keep as low-priority watch item; close if zero recurrences appear in the next broad live sweep.</item>
      </deliverables>
    </objective>

    <objective priority="P3" id="optional_operator_housekeeping">
      <title>Optional Operator Housekeeping (Pre-`#1030` Pins, Gated Subsystems &amp; Workspace Pruning)</title>
      <context>
        Zero runtime or production impact; demoted from P1 to P3 as purely optional operator housekeeping. `LaunchReadiness` is live at `9/11 READY` (`0 OPEN` in `/admin/dashboard` Priority Queue; `RAILWAY_API_TOKEN` configured), with only `esms-spl-mirror` (`0/6`) and `amazon-fresh` (`0/4`) intentionally `OFF`.
      </context>
      <deliverables>
        <item>Optionally re-onboard the two pre-`#1030` `REFUSE_FABRICATED_PIN` accounts (`&lt;user-1-email&gt;`, `&lt;user-2-email&gt;`) with verified birthplaces if accurate charts/constitutions are wanted.</item>
        <item>Keep `esms-spl-mirror` and `amazon-fresh` gated until Solana Token-2022 mints or Amazon PA-API credentials are intentionally activated.</item>
        <item>iCloud occasionally resurrects files deleted from git into the Desktop checkout (`2` reverted files + `8` deleted ghost files were verified against git history and cleaned on `2026-12-09`, leaving `/Users/cookingwithcastro/Desktop/WhatToEatNext-master` clean on `master`). If `bun run check:untracked` ever fails in Desktop, verify blob SHA or `dataless` byte-size parity against `git log --all --raw` before unlinking, and never delete anything that does not match history.</item>
        <item>Optionally archive/clean `~/wten-work/_ghosts-2026-11-21/` and `~/wten-work/_git-icloud-dups-2026-11-23/`. Superseded PR `#1144` (`docs/handoff-v5.47`) is closed and its remote branch deleted, local/remote `main` (`0bd9cd66`) is confirmed absent, and `23` stale remote-tracking refs were pruned (`2026-12-11`).</item>
        <item>Pruned all `3` stale `0bd9cd66` Antigravity worktrees (`cuisine_recommender_overhaul`, `esms_v2_full_cutover`, `unified_physics_zod_triage`) and their local branches (`2026-12-11`), alongside prior `v5.45`–`v5.56` worktrees, `~/wten-work/shop-and-lab-hardening` (`#1175`), `~/wten-work/prebuilt-clock-hydration` (`fix/prebuilt-clock-hydration-pr`), `.claude/worktrees/lucid-stonebraker-928eec` (`fix/prebuilt-clock-hydration`), and merged branch `fix/rpc-url-validation` (`#881`). Remaining untouched under `~/wten-work/`: `_review` (`916K`, `numbers/`), `_tools` (`756K`, AST/mutation helpers), and `cosmic-billing-repair.sql` (`3.5K`), plus `.claude/worktrees/elastic-borg-c175c6` and `historical_agent_reviews_profile` (`83be2d04`).</item>
        <item>Do NOT run `~/wten-work/cosmic-billing-repair.sql` (`2026-11-29`): it was never applied, and its step 3 moves tokens.</item>
      </deliverables>
    </objective>

    <objective priority="CLOSED" id="closed_tracks_v5_57">
      <title>Closed Foundations (Cross-Repo esms-v2.0 Campaign Complete Across WTEN #1155/#1156 + ASOL #113 32f3a38 &amp; 3.83 GB R2 PNG Reclaim)</title>
      <context>The **Cross-Repo Unified Physics `esms-v2.0` Cutover Campaign is COMPLETE** across both `WhatToEatNext` (`#1145`, `#1147`, `#1148`, `#1155` `0710afe0`, `#1156` `5b47a33e`; `5,676/5,676` `user_profiles`, `8/8` `alchemical_constitutions`, `1,113/1,113` `recipes.read_model`, `1/1` `manual_companion_charts`, `192/192` `daily_ephemeris_cache`) and `alchm-agents-solana` (`#113` `32f3a38`; `7/7` Railway services `SUCCESS`, `&lt;= 1e-12` conformance across `27/27` golden charts in TS + Python, `145` charted `Postgres-AgentSOL` rows backfilled with `needsUpdate=0` / `alreadyV2Skipped=145`, live `api.agents.alchm.kitchen` serving `physicsVersion: "esms-v2.0"`, and `discriminant-faucet.ts` uniform vector scaling `402` fix live). Site-Wide Nano Banana 3 Visual Asset Overhaul (`#1152`–`#1154`) and post-deploy R2 legacy PNG cleanup (`3.83 GB` reclaimed) are complete (`1,009/1,009` ingredients, `578/578` public recipes, `27/27` methods, `15/15` cuisines `100% OK`). Prior foundations (`#1026`–`#1186`, including `#1185` Migration `113` closing all `#1161` shop burn residuals) and baseline floors remain locked in `.lint-debt-baseline.json`, `.bare-json-casts-baseline.json`, `.read-json-baseline.json`, and `.route-validation-baseline.json`.</context>
    </objective>
  </next_horizon_backlog>

  <verification_gates mandatory_before_commit="true">
    <gate order="1" command="lsof -ti:3000 -ti:5175 ; git status -sb &amp;&amp; git worktree list">Verify no unintended server listeners (exit `1` = no listener) or cross-session workspace conflicts before starting, without letting `lsof` short-circuit Git checks.</gate>
    <gate order="2" command="bun run verify:static">All 14 static gates must pass (`check:untracked`, `check:route-validation` `0` unvalidated / `134` body-reading / `304` total, `check:read-json` `0` unvalidated / `269` calls, `check:bare-json` `0` prod / `9` test, `check:diff-assertions` `0` new casts, `check:snapshot-witness` `100%`, `test:gates`, `check:scripts`, `check:helpers-typecheck`, `typecheck`, `lint` (`0` warnings, `--max-warnings=0`), `lint:scripts` (`0` warnings), `lint:debt`, `audit:dead-modules` `0` unreachable). Keep live metrics at or below the committed baseline: `trackedTotal &lt;= 361`, `casts &lt;= 71` (`0` `as any`, `production &lt;= 51`, `test &lt;= 20`), `assertionSites &lt;= 2290` (`asAny: 0`, `chained &lt;= 71`, `single &lt;= 2219`, `production &lt;= 1746`, `test &lt;= 544`, `nonNull &lt;= 528`), `looseOptionality &lt;= 133`, `preferNullish &lt;= 228`, `declined &lt;= 4408` (`no-void &lt;= 313`).</gate>
    <gate order="3" command="bun run test --passWithNoTests &amp;&amp; python3 -m pytest backend/tests/ --ignore=backend/tests/test_migrations_postgres.py -q">Jest must remain at or above the `v5.65` floor (`991` passed suites / `12,746` passed tests; `12` skipped suites / `158` skipped tests). Plus `1,768/1,768` Python non-Postgres backend tests (`2` skipped) passing (`backend/tests/test_migrations_postgres.py` runs in CI against disposable PostgreSQL).</gate>
    <gate order="4" command="bun run build">Production build and all `18` `scripts/check-route-sizes.cjs` route ceilings must pass for any non-doc code change (`/recipe-builder` `~171.0 kB` page-only / `~697.6 kB` w/ layouts vs `200 / 710 kB` max, `/` `~191.0 kB` page-only / `~716.8 kB` w/ layouts vs `220 / 740 kB` max, `/onboarding` `~228.0 kB` page-only / `~691.7 kB` w/ layouts vs `260 / 730 kB` max, `/kitchen-lab/simulator` `~17.2 kB` own / `~130.0 kB` page-only / `~711.0 kB` w/ layouts vs `25 / 145 / 735 kB` max; closest to their own-code limits are `/menu-planner` `51.2 / 60 kB`, `/kitchen-lab/baking` `103.0 / 110 kB` and `/kitchen-lab/butcher` `45.7 / 50 kB`; docs-only PRs need no build — state explicitly in the PR body).</gate>
    <gate order="5" command="adversarial review">Review diff on correctness/security and regression lenses before pushing; verify clean working tree and PR CI status.</gate>
  </verification_gates>

</session_handoff>
