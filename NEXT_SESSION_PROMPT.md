<session_handoff version="5.68.0" date="2026-12-31" engine="alchm-crucible">

  <metadata>
    <repository>WhatToEatNext</repository>
    <base_branch commit="2f138b011b41d2393220c1d821941b47f60b6c0d">master</base_branch>
    <baseline_seal sha256="bb200ba7995615de86b586ca915a341a200896c589855e8d33e0fd002ff9d287" health="89" />
    <hardware_profile>Apple Silicon / 16 GB Unified Memory</hardware_profile>
    <runtime_policy>Bun-strict (bun run ..., bunx ..., bun --bun run dev). Never invoke npm or npx. Ports monitored: 3000 5173 5175 8080 8899.</runtime_policy>
  </metadata>

  <boot_sequence mandatory="true">
    <step order="1" name="process_hygiene">
      In the SHARED checkout (`.`, cleaned of iCloud ghosts, on `master` synced to `origin/master` via `bun install --frozen-lockfile` on `2026-12-16`), before touching anything, inspect listeners (`lsof -ti:3000 -ti:5175`, noting exit `1` means no listener, not a failure) independently of `git status -sb`, `git reflog -5`, and `git worktree list`. Other tools and sessions (Codex, Antigravity, IDE, Claude) may work concurrently and iCloud Drive may resurrect historical deleted blobs onto `~/Desktop`: treat any dirty file, running dev server, or branch you did not create as someone else's (or verify exact blob/size parity against git history before cleaning), and do not reset, clean, switch, stage, or fast-forward the shared checkout blindly. Verify swap load (`~/.gemini/config/skills/process-hygiene/scripts/cleanup-servers.sh --dry-run`) before heavy lint/verify runs on 16 GB RAM.
    </step>
    <step order="2" name="own_worktree">
      Cut new feature/fix work cleanly in a branch or isolated worktree off `origin/master`. For isolated worktrees OUTSIDE `~/Desktop` (iCloud) and outside `.claude/` or `.worktrees/` (Jest ignores those): `mkdir -p ~/wten-work &amp;&amp; git fetch origin master &amp;&amp; git worktree add ~/wten-work/&lt;name&gt; -b &lt;branch&gt; origin/master`, symlink `node_modules` (`[ -e node_modules ] || ln -s ~/Desktop/WhatToEatNext-master/node_modules node_modules`), and copy the three git-ignored `.husky/_/` files (`h`, `.gitignore`, `pre-commit`) so the `pre-commit` hook runs. IMPORTANT: dependency-update worktrees that run `bun install` MUST NOT symlink `node_modules` to `~/Desktop/WhatToEatNext-master/node_modules` — let them install their own real `node_modules`. Use `git -C &lt;worktree&gt;` or absolute paths in shell commands.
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
    <invariant id="static_ratchets" mandatory="true" tscErrors="0" eslintErrors="0" eslintWarnings="0" asAnyProduction="0" asUnknownAsProduction="51" singleAsProduction="1692" nonNullBangProduction="195" wireJsonCastsProduction="0" jsonParseCastsProduction="34" unvalidatedRequestBodies="2" deadModules="3" untrackedSourceFiles="0">
      Committed baseline .alchm/baselines/crucible-baseline.json is machine-owned truth (seal bb200ba7995615de...). Never hand-edit it; lock improvements exclusively via alchm crucible ratchet.
      Live baseline snapshot: health=89/100, tscErrors=0, eslintErrors=0, eslintWarnings=0, asAnyProd=0, asUnknownAsProd=51, singleAsProd=1692, nonNullBangProd=195, wireJsonProd=0, jsonParseProd=34, unvalidatedReqBodies=2, deadModules=3, untrackedSource=0.
    </invariant>
    <invariant id="database_migrations" mandatory="true">
      Deployment runners (`scripts/migrate.ts` and `backend/scripts/run_init_migrations.py`) read `database/init/*.sql` exclusively (the unused `src/lib/database/migrations/` mirror was retired in `#1032`), sorting by integer prefix `(int(prefix), filename)` and tracking applied filenames in `_migrations`. Historical shared prefixes `100` (`100-search-zero-result-gaps.sql`, `100-viewer-session-tracking.sql`) and `101` (`101-cosmic-generation-operations.sql`, `101-traffic-indexes-and-retention.sql`) are already applied on Railway Postgres (`117` total applied migrations through `110`: `108-telemetry-and-feed-retention.sql` applied at `2026-11-27T17:47:12.408Z`, `109-free-recipe-reservation.sql` merged in `#1106` `785620a9` and verified applied at `2026-12-06T19:56:35.715Z`, and `110-physics-model-version.sql` merged in `#1147` `6dc88457` and verified applied on production Railway Postgres at `2026-12-09T17:35:44.215Z` with nullable `physics_model_version VARCHAR(16)` live on `alchemical_constitutions` and `user_profiles`) and MUST NEVER be renamed . `111-unlock-restaurant-creator-one-time.sql` (`#1165` `17764887`) is applied too: the public storefront shows its effect. `112-user-purchases-unique-transaction-group.sql` (`#1175` `64ea3f5e`) is applied on production Railway Postgres (`2026-12-16T17:44:47.692Z`, `uq_user_purchases_transaction_group` live on `user_purchases`). `113-esms-shop-orders.sql` (`#1185` `e2656abe`) is applied on production Railway Postgres (`2026-12-22T14:46:10.196Z`, `public.esms_shop_orders` live). `114-vessel-experiments.sql` (`#1194` `2f138b01`) is applied on production Railway Postgres (`2026-12-30T23:02:55.017Z`, `public.vessel_experiments` live with `26` columns via Railway deploy `bb909514` `SUCCESS`). **The next free prefix is `115`.** `backend/tests/test_migration_names.py` (`UNIQUE_PREFIX_FLOOR = 105`) enforces unique prefixes `&gt;= 105` and verifies `database/init/` is the sole migration directory (`23/23` Python migration name/runner tests).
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
      `pre-commit` runs `next typegen` + `tsc` (`bun run typecheck`) + `lint:changed`. `pre-push` runs `bun run verify` (`verify:static` + full Jest suite; ~15-20 min under load) and does NOT run `next build`: run `bun run build` (and `scripts/check-route-sizes.cjs`) yourself before opening a code PR (docs-only PRs need no build; state so in the PR body). Never use `SKIP_VERIFY` unless full `bun run verify` has already passed cleanly on that exact committed tree (`FAST_PUSH=1` skips duplicate verification). Push with SSH keepalive (`CI=true GIT_SSH_COMMAND='ssh -o ServerAliveInterval=15 -o ServerAliveCountMax=40 -o TCPKeepAlive=yes' git push origin "${SHA}:refs/heads/${BR}"`) and verify `gh api repos/gregcastro23/WhatToEatNext/git/ref/heads/&lt;branch&gt; --jq .object.sha`. Note that `scripts/checkLintDebt.ts` enforces `WATCHDOG_MS = 480_000` (8 min): on 16 GB RAM under heavy swap, avoid running concurrent browsers/builds/dev servers during `lint:debt` or `verify`. When running `railway run --service Postgres` scripts from an isolated worktree, invoke `railway run` from `.` (where `~/.railway/config.json` binds the project link) and `cd` into the worktree inside the subshell.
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
    <invariant id="celestial_ordering_and_3d_fbd_contracts" mandatory="true">
      Preserve the cross-surface ordering invariant established in `#1191`: **Historical Return MUST always render after Current Chart Placements** (`/` `#tonight-placements` -&gt; `#tonight-experiment` -&gt; `#tonight-historical-return`, `/celestial-lab/alchm` `#alchm-current-placements` above `HistoricalEchoes`, and `HistoricalEchoes` current column before return column). In 3D FBD (`fbd3dMath.ts`, `fbd3dProjection.ts`, `PlanetFBDStageSvg.tsx`, `planetaryEcosystemScene.ts`), keep `FBD_RESULTANT_BADGE` registered as a collision obstacle (`0` pill-to-pill and `0` pill-to-resultant overlaps across all `60` sky/preset/planet views), numeric sRGB hex colors in Three.js, and deterministic WebGL disposal + Vector 3D fallback.
    </invariant>
    <invariant id="vercel_build_memory_and_deploy_hygiene" mandatory="true">
      Two standing build guardrails from `#1186`–`#1192`: (1) **Heap headroom vs. container RAM** — `vercel.json` sets `build.env.NODE_OPTIONS="--max-old-space-size=6144"` on Vercel's 8 GB Standard Build Machine (`~2 GB` headroom for OS, Bun/Node runtime, and child workers). If a future deploy ever fails with Linux cgroup `SIGKILL` (`exit 137`) instead of V8's `exit 134`, dial `NODE_OPTIONS` to `5120`–`5632` and enable Next.js `experimental.webpackMemoryOptimizations: true`. (2) **Silent deploy drift** — four consecutive production deploys failed after `#1186` before `#1191` surfaced it; track adding a Vercel deployment check / failure alert so broken deploys cannot stack up unnoticed.
    </invariant>
    <invariant id="no_credential_forgery" mandatory="true">
      NEVER read `JWT_SECRET` (or any session/signing secret) and NEVER mint, sign, or forge a user or admin JWT or session cookie against production or staging, even to "just verify" an admin route. This was breached once on `2026-11-24` (a 60-second admin JWT for `&lt;operator-email&gt;` was signed locally with the production `JWT_SECRET` and used against `/api/admin/*`; no external exposure, token long expired, operator informed and ruled it forbidden). If an authenticated page or admin API needs checking, ASK the operator to load it. Sanctioned machine paths only: the documented `INTERNAL_API_SECRET` bearer that Railway crons use (`POST /api/admin/digest?dryRun=true`), read-only DB queries via `railway run --service Postgres`, and public endpoints. Do not run `vercel env pull` for the full production environment; fetch only the single variable a check needs, into a temp file that is deleted in the same command.
    </invariant>
  </hard_invariants>

  <completed_state do_not_reaudit="true">
    <cold_archive path=".alchm/history/completed-tracks.xml" track_count="70" sha256="573ef8b86fb91d36c6f5cc42251948af2f335cfbf146b326cb30e2e81a7a7c42" />
    <track id="84" name="Alchm Crucible v1.1 Rollout (#1189 053373d3) (v5.66)">
      <item>Merged `#1189` (`053373d3`): rolled out `.alchm/config.json`, `.alchm/baselines/crucible-baseline.json` (seal `8aaaa9bb`, `health=89`), `.alchm/history/completed-tracks.xml`, `AGENTS.md` protocol, and `.husky/pre-push` integration (`ALCHM_AGENT=1 alchm verify --pre-push --agent`).</item>
    </track>
    <track id="85" name="Explicit Sky Placements, 3D Planetary Free-Body Diagrams &amp; Vas Hermeticum Vessel Experiment Session (#1191 e4ae24d5) (v5.67)">
      <item>Merged `#1191` (`e4ae24d5a1483cf3bb3f9b1e442dcf4eb6dedd36`, `2026-12-30T19:36:07Z`): (1) promoted explicit Current Planetary Placements onto `/` (`#tonight-placements`), upgraded `PlanetaryChart.tsx` &amp; `PlanetaryContributionsChart.tsx` (`spreadCircularAngles` w/ `unwrapAtLargestGap` across `359°/0°`), wired header `PlanetaryChip` + hero CTAs, and enforced Historical Return after Current Placements across `/`, `/celestial-lab/alchm`, and `HistoricalEchoes`; (2) overhauled Planetary Free-Body Diagrams into 3D orthogonal `Z`-strata (`fbd3dMath.ts`, `fbd3dProjection.ts`, `PlanetFBDStageSvg.tsx`, `PlanetFBDCard.tsx`) with `0/60` overlaps and added the single-canvas Three.js WebGL 3D Planetary Force Observatory (`PlanetaryEcosystem3DStage.tsx`, `planetaryEcosystemScene.ts`, `PlanetaryEcosystemFallbackSvg.tsx`) on `/celestial-lab/mechanics` and `/celestial-lab/standing-chart`; (3) shipped the 5-act Vas Hermeticum Vessel Experiment Session (`#tonight-experiment`, `src/components/home/experiment/**`) with ESMS catalyst presets, IF97 vessel controls, sealed **Inception Chart** stamping, live timer + `&lt;progress&gt;`, sensory ESMS scorecard, Markdown dossier export, and `localStorage` archive (`wten.vesselExperiments.v1`, cap 10). Verified across `994` Jest suites (`12,768` tests), `14/14` static gates, and `18/18` route bundle ceilings.</item>
    </track>
    <track id="86" name="Vercel Build OOM Recovery, Static-Debt Ratchet &amp; Live Production Hydration QA (#1192 bce21f34) (v5.67)">
      <item>Diagnosed and fixed 5 consecutive Vercel Production build failures since `#1186` (`5d8d0d54`): `vercel.json` capped `build.env.NODE_OPTIONS` at `--max-old-space-size=3072`, causing webpack OOM (`exit 134`, `Mark-Compact 2935.6 (3090.7) MB`). Merged `#1192` (`bce21f3487dd7a83b0964d2b068fb4256f5941fb`, `2026-12-30T20:33:58Z`) raising `build.env.NODE_OPTIONS` to `--max-old-space-size=6144` (CI `14` green, `0` failing); Vercel production deploy `alchm-kitchen-m8dnlos1p-cookingwithcastro-llc.vercel.app` reached `● Ready` (`18/18` route budgets passing, `/` at `721.8 kB / 740 kB`).</item>
      <item>Locked `#1191` static-debt reductions via `bun run lint:debt:ratchet`: `assertionSites: 2290 -&gt; 2289` (`single: 2219 -&gt; 2218`, `production: 1746 -&gt; 1745`), `preferNullishCoalescing: 228 -&gt; 227`, and `declined: 4408 -&gt; 4398` (`explicit-function-return-type: 1166 -&gt; 1155`, `explicit-module-boundary-types: 527 -&gt; 524`, `no-void: 313 -&gt; 311`).</item>
      <item>Completed live unauthenticated production browser hydration QA on `https://alchm.kitchen` (`2026-12-30`): `0` console errors, `0` page errors, `0` CSP violations, `0` React `#418`/`#425` hydration errors, and `0` WebGL errors across `/`, `/celestial-lab/alchm`, and `/celestial-lab/mechanics`. Verified `LivePriceTicker` settles to `LIVE`, `/` vertical order (`#tonight-placements` `y=1642` -&gt; `#tonight-experiment` `y=4980` -&gt; `#tonight-historical-return` `y=9145`), `Spirit catalyst` switch (`Distillatio` / `saucier_2qt_copper` / `68°C` / `28 kPa`), `/celestial-lab/alchm` order (`#alchm-current-placements` bottom `6860` &lt; `HistoricalEchoes` `y=6965`), and `/celestial-lab/mechanics` WebGL `&lt;canvas&gt;` Observatory (`454x388px`) + all `10` FBD SVGs. Only HTTP `&gt;= 400` observed: expected signed-out `401` on `GET /api/economy/balance` (`/` &amp; `/celestial-lab/alchm`) and `POST /api/economy/practice` (`/`).</item>
    </track>
    <track id="87" name="Vas Hermeticum Vessel Experiment Phase 2 — Migration 114, Pure Wire Parsers, ESMS Economy Loop, Lab Book &amp; Handoffs (#1194 2f138b01)">
      <item>Merged `#1194` (`2f138b011b41d2393220c1d821941b47f60b6c0d`, `2026-12-30T23:02:27Z`): (1) added Migration `114` (`database/init/114-vessel-experiments.sql`, applied on live Railway Postgres at `2026-12-30T23:02:55.017Z`, `public.vessel_experiments` live with `26` columns); (2) replaced `zod` inside `experimentTypes.ts` and `inceptionChartBuilder.ts` with zero-dependency runtime wire parsers (`src/lib/api/parsers/vesselExperiment{Primitives,WireParser}.ts`, `0` `as`/`!`/`any`, guard tests); (3) shipped `/api/experiments`, `/api/experiments/merge`, and `/api/experiments/[id]` with opt-in single-axis ESMS catalyst debit (`vessel_experiment_catalyst`, `402` on insufficient funds, idempotent refund on post-debit persist failure), server-only `vessel_experiment_completed` (`2 Matter`, once-ever), and anonymous `localStorage` merge; (4) wired `/kitchen-lab/simulator` and `/cosmic-recipe` handoff banners, permanent Lab Book view (`/kitchen-lab/lab-book#vessel-experiments`), and SSR shareable dossier card (`/kitchen-lab/lab-book/experiments/[slug]`). Verified across `14/14` static gates, `997` Jest suites (`12,778` tests), `18/18` route bundle ceilings (`/` `723.7 / 740 kB`), and `14/14` CI checks.</item>
      <item>Vercel production deploy `alchm-kitchen-3mxus7svt-cookingwithcastro-llc.vercel.app` cleared **`● Ready`** (`2m 27s` build, `1m 27s` post-build, `0` OOM / `0` exit `137` memory pressure under `6144 MB` heap).</item>
      <item>Signed-out live Phase 2 smoke pass on `https://alchm.kitchen` (`2026-12-31`): `0` console/page/CSP/React `#418`/`#425` errors across all 6 routes; `POST /api/economy/practice` and `/api/experiments` fired `0` times on `/` load and guest ignition (`EXP-20261231-8066`); Simulator banner (`Braise`, `Shallot`, `Red Wine`), Cosmic Formula pre-seed notice, Lab Book local archive, and `404` missing-slug UI all verified. Follow-up cleanup gated `useTokenEconomy({ enabled: isAuthenticated })` in `VesselExperimentSession.tsx` and `fetchBalances()` in `celestial-lab/alchm/page.tsx` to eliminate the remaining signed-out `GET /api/economy/balance` `401`s (and false `Degraded Data` banner on `/celestial-lab/alchm`).</item>
    </track>
  </completed_state>

  <next_horizon_backlog priority_ordered="true">
    <objective priority="P1" id="operator_phase2_signed_in_smoke">
      <title>Signed-In Phase 2 End-to-End Smoke Verification (Operator Action)</title>
      <deliverables>
        <item>While signed in on `https://alchm.kitchen` (per `no_credential_forgery`), verify: (1) anonymous `wten.vesselExperiments.v1` merges via `POST /api/experiments/merge`; (2) opt-in **Commit Real ESMS on Ignition** debits the chosen axis cleanly (`402` on low balance); (3) completing the session triggers the one-shot `2 Matter` yield reward; (4) `/kitchen-lab/lab-book#vessel-experiments` lists saved runs; and (5) owner-only vs. public `/kitchen-lab/lab-book/experiments/[slug]` privacy works as expected.</item>
      </deliverables>
    </objective>

    <objective priority="P2" id="home_bundle_headroom_reclaim">
      <title>Widen `/` True First-Load Bundle Headroom (`723.7 / 740 kB` -&gt; `&lt; 708 kB`)</title>
      <deliverables>
        <item>`zod` was already removed from `experimentTypes.ts` &amp; `inceptionChartBuilder.ts` in `#1194`. Audit shared `/` layout chunks if additional headroom beyond `16.3 kB` is desired.</item>
      </deliverables>
    </objective>

    <objective priority="P3" id="simulator_ingredient_alias_handoff">
      <title>Improve Vessel Experiment -&gt; Pan Simulator Ingredient Alias Matching</title>
      <deliverables>
        <item>During the `2026-12-31` live smoke pass, `Beef short rib` and `Black garlic` from the `Matter` preset query string did not resolve to simulator ingredient IDs (only `Shallot` and `Red Wine` matched). Map preset `sampleIngredients` to canonical simulator ingredient IDs.</item>
      </deliverables>
    </objective>

    <objective priority="P2" id="fbd_3d_natal_transit_and_aspect_filaments">
      <title>3D FBD &amp; Observatory Phase 2 — Natal-vs-Transit Dual Strata &amp; 3D Aspect Filaments</title>
      <deliverables>
        <item>Extend `/celestial-lab/mechanics` and `/celestial-lab/standing-chart` with a toggleable Natal + Live Transit dual-strata comparison (for authenticated profiles with verified birth instants) and optional 3D aspect force filaments (`conjunction`, `trine`, `square`, `opposition`) in `planetaryEcosystemScene.ts` while preserving `0` pill overlaps and reduced-motion/SVG fallback parity.</item>
      </deliverables>
    </objective>

    <objective priority="P2" id="vercel_deploy_failure_alerting">
      <title>Prevent Silent Vercel Deploy Drift</title>
      <deliverables>
        <item>Add a Vercel production/preview deployment status check or failure alert (webhook/GitHub status) so consecutive failed deploys like `#1186`–`#1191` cannot stack up unnoticed.</item>
      </deliverables>
    </objective>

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
        <item>Continue burning down `.lint-debt-baseline.json` (`trackedTotal: 361`, `casts: 71` with `asAny: 0` / `production: 51` across all of `src/`, `no-unsafe-assignment: 0`, `no-unsafe-call: 0`, `no-unsafe-return: 0`, `no-unsafe-argument: 0`, `no-unsafe-member-access: 0`, `no-explicit-any: 0`, `no-unnecessary-condition: 361`, `assertionSites: 2289` (`single: 2218`, `production: 1745`), `nonNull: 528`, `preferNullishCoalescing: 227`, `looseOptionality: 133`, `declined: 4398` / `no-void: 311`) and lock improvements with `bun run lint:debt:ratchet`.</item>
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
        <item>iCloud occasionally resurrects files deleted from git into the Desktop checkout (`2` reverted files + `8` deleted ghost files were verified against git history and cleaned on `2026-12-09`, leaving `.` clean on `master`). If `bun run check:untracked` ever fails in Desktop, verify blob SHA or `dataless` byte-size parity against `git log --all --raw` before unlinking, and never delete anything that does not match history.</item>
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
    <gate order="2" command="bun run verify:static">All 14 static gates must pass (`check:untracked`, `check:route-validation` `0` unvalidated / `137` body-reading / `307` total, `check:read-json` `0` unvalidated / `276` calls, `check:bare-json` `0` prod / `9` test, `check:diff-assertions` `0` new casts, `check:snapshot-witness` `100%`, `test:gates`, `check:scripts`, `check:helpers-typecheck`, `typecheck`, `lint` (`0` warnings, `--max-warnings=0`), `lint:scripts` (`0` warnings), `lint:debt`, `audit:dead-modules` `0` unreachable). Keep live metrics at or below the committed baseline: `trackedTotal &lt;= 361`, `casts &lt;= 71` (`0` `as any`, `production &lt;= 51`, `test &lt;= 20`), `assertionSites &lt;= 2289` (`asAny: 0`, `chained &lt;= 71`, `single &lt;= 2218`, `production &lt;= 1745`, `test &lt;= 544`, `nonNull &lt;= 528`), `looseOptionality &lt;= 133`, `preferNullish &lt;= 227`, `declined &lt;= 4398` (`no-void &lt;= 311`).</gate>
    <gate order="3" command="bun run test --passWithNoTests &amp;&amp; python3 -m pytest backend/tests/ --ignore=backend/tests/test_migrations_postgres.py -q">Jest must remain at or above the `#1194` floor (`997` passed suites / `12,778` passed tests; `12` skipped suites / `158` skipped tests). Plus `1,768/1,768` Python non-Postgres backend tests (`2` skipped) passing (`backend/tests/test_migrations_postgres.py` runs in CI against disposable PostgreSQL).</gate>
    <gate order="4" command="bun run build">Production build and all `18` `scripts/check-route-sizes.cjs` route ceilings must pass for any non-doc code change (`/` `~31.2 kB` own / `~186.0 kB` page-only / `~721.8 kB` w/ layouts vs `50 / 220 / 740 kB` max, `/recipe-builder` `~171.0 kB` page-only / `~707.5 kB` w/ layouts vs `200 / 710 kB` max, `/onboarding` `~227.0 kB` page-only / `~701.5 kB` w/ layouts vs `260 / 730 kB` max, `/kitchen-lab/simulator` `~17.2 kB` own / `~130.0 kB` page-only / `~711.7 kB` w/ layouts vs `25 / 145 / 735 kB` max; closest to their own-code limits are `/menu-planner` `51.0 / 60 kB`, `/kitchen-lab/baking` `103.0 / 110 kB` and `/kitchen-lab/butcher` `45.6 / 50 kB`; docs-only PRs need no build — state explicitly in the PR body).</gate>
    <gate order="5" command="adversarial review">Review diff on correctness/security and regression lenses before pushing; verify clean working tree and PR CI status.</gate>
  </verification_gates>

</session_handoff>
