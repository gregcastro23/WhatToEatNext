<agent_operating_protocol repo="WhatToEatNext" engine="alchm-crucible" version="1.1.0">
  <runtime_policy mandatory="true">
    <package_manager>Bun-strict (`bun run ...`, `bunx ...`, `bun --bun run dev`). Never invoke `npm` or `npx`.</package_manager>
    <port_hygiene>Check listeners on ports `3000` and `5175` (`lsof -ti:3000 -ti:5175`; exit 1 = clean) before starting dev servers; terminate spawned servers before finishing.</port_hygiene>
    <hardware_budget>Apple Silicon / 16 GB unified memory. Avoid concurrent builds/browsers during full scans or `lint:debt`.</hardware_budget>
  </runtime_policy>

  <crucible_workflow mandatory="true">
    <step order="1" name="boot_brief">Run `alchm brief --task &lt;ID&gt;` (&lt;1,200 tokens) instead of reading cold archives in `.alchm/history/completed-tracks.xml`.</step>
    <step order="2" name="isolate_worktree">Run `alchm worktree create &lt;slug&gt; --base origin/master` (under `~/alchm-work/`, outside iCloud `~/Desktop`). Never commit or push directly to `master` (GitHub ruleset `GH013` requires PR checks).</step>
    <step order="3" name="fast_inner_loop">During edits, run `alchm check --agent` (docs-only fast path, diffGuard, changed-file eslint, incremental tsc, tree-hash receipt cache).</step>
    <step order="4" name="risk_gated_crosscheck">Before sealing, run `alchm crosscheck --agent` (uses `$0.00` local verifier on low-risk diffs; escalates to external council on `.alchm/config.json` globs — `database/init/**`, `crates/thermo-core/**`, `public/wasm/**`, `src/app/api/**`, `src/lib/auth/**`, `src/lib/database/**`, `src/lib/economy/**`, `scripts/check-route-sizes.cjs`, `next.config.*` — or &gt;150 lines).</step>
    <step order="5" name="atomic_seal">Close out with `alchm seal --agent` alongside WTEN's `bun run verify:static` / `bun run verify` and `bun run build` (for code PRs; enforces all `18` route bundle ceilings).</step>
    <step order="6" name="pre_push_hook">`.husky/pre-push` exports `PATH="$HOME/.bun/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"` and chains `ALCHM_AGENT=1 alchm verify --pre-push --agent` so non-interactive clients verify clean HEAD receipts.</step>
  </crucible_workflow>

  <hard_invariants>
    <invariant id="machine_owned_baselines" mandatory="true">Never hand-edit `.alchm/baselines/crucible-baseline.json`, `.alchm/history/completed-tracks.xml`, `.lint-debt-baseline.json`, `.bare-json-casts-baseline.json`, `.read-json-baseline.json`, or `.route-validation-baseline.json`. Crucible sits alongside WTEN's existing ratchets — never delete or weaken them.</invariant>
    <invariant id="no_credential_forgery" mandatory="true">Never read `JWT_SECRET` or forge production/staging JWTs or session cookies. Use sanctioned machine paths (`INTERNAL_API_SECRET` bearer, read-only DB queries, public endpoints) or ask the operator to load authenticated pages.</invariant>
    <invariant id="cache_gitignore" mandatory="true">Keep `.alchm/cache/`, `.alchm/runs/`, and `.alchm/workspaces.json` git-ignored while committing `.alchm/baselines/`, `.alchm/history/`, and `.alchm/config.json`.</invariant>
  </hard_invariants>
</agent_operating_protocol>
