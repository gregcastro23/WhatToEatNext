# The Unified Alchm Physics Model (v2)

Status: **SOLE CANONICAL ENGINE (`esms-v2.0`) ACTIVE ECOSYSTEM-WIDE IN WTEN (`v1` RETIRED 2026-12-10)** (operator rulings locked 2026-12-09; Track A `#1145` `b55aaa38`, Physics v2 Bridge `#1147` `6dc88457` with Migration `110` verified `117/117` in production, Track B `esms-v2.0` `#1148` `c753aacd`, and clean-slate `esms-v2.0` full cutover retiring `v1` physics across TS, Python, live sky, human charts, historical agents, DB writers, and conformal tests; cross-repo rollout remains for AlchmAgentsETH, PlanetaryAgents, and Pentacles; original 20 decisions taken 2026-07-20).
Scope: WhatToEatNext (WTEN), AlchmAgentsETH, Pentacles, and PlanetaryAgents.

This supersedes the per-repo engines. Today all four repos compute ESMS
differently and **disagree axiomatically** — verified from source, not recalled:

| Repo | Current rule |
|---|---|
| WTEN | ESMS from planet identity × sect. `planetaryAlchemyMapping.ts:7`: *"ESMS values CANNOT be derived from elemental properties"* |
| Pentacles | `math.js:78` — `compToEsms = (c) => [c.Fire, c.Water, c.Earth, c.Air]`. ESMS **is** elements, by identity cast |
| AlchmAgentsETH | `astrological-dignities-engine.ts:305` — `spirit * dignity_multiplier * signQuality.fire`. ESMS **times** elemental quality |
| PlanetaryAgents | ≥5 live ESMS/dignity sources; dignity multiplier `(strength+5)/10`, Neutral = **0.5** |

## Implementation Status (verified 2026-12-10 — `v1` Retired, `esms-v2.0` Canonical)

- **Implemented via ESMS 2.0 (`642872c2`, `#683`, `#685`, `#695`, `#721`, `#1078`):**
  - Decisions `1` (planet identity × sect), `3` (positional Ascendant vessel, though Ascendant-only and using a different function than `SYNTHESIS_MODEL.md §7`), `4–6, 9` as `Λ = M̂ · (r̄ / r)²` (`getGravitationalInertia`) and `M̂ · (r̄ / r)³` (`getTidalPull`) in `src/utils/planetaryAlchemyMapping.ts:413-430` (`getTidalPull` is currently exercised in tests only), `7` (by deletion of the unused food scale in `src/utils/dignityScales.ts:12-17`; no lint rule enforces separation), `10` (cosine-bell falloff), `12` (10 planets + Ascendant aspect universe), and `16` (reconciliation invariant).
  - Python `POST /api/user/onboarding` (uncalled clock-only sect proxy) is retired, and the Base ESMS bridge (`src/app/api/economy/claim-onchain/route.ts`, `src/services/chainReconcileService.ts`, and `src/app/api/economy/shop/purchase/route.ts`) is unified onto `src/lib/economy/esmsQuantization.ts` (`quantizeLedgerEsms`, `quantizeClaimAmounts`, and `formatStoredLedgerEsms` for cumulative `DECIMAL(12, 4)` balances with exact base-10 4-dp floor, preserving single-chart `quantizeEsms` with `ESMS_K_MAX = 100`).
- **Implemented via Track A (`#1145` `b55aaa38`) & Physics v2 Bridge (`2026-12-09`, zero v1 golden-chart or stored-balance churn):**
  - Canonical `Λ = C` (`getGravitationalInertia`) ruled and documented **unclamped**; `esmsCouplingGain` (`src/utils/astrology/geocentricVectors.ts`) upgraded from `1 / max(|r|², 0.01)` to dimensionless `(r̄_k / max(|r_k|, 1e-9))²`.
  - Decision `2` diurnal-default removal **implemented across both phases**: Phase 1 (`#1145`) removed `= true` / `= True` from all `5` core TS/Python engine signatures and wired `resolveNatalSect` (`src/utils/astrology/natalSectResolver.ts`) into `triplicatePricing.ts`, `agentRecipePrewarm.ts`, and `DailyYieldService.ts`; Phase 2 swept all `17` secondary UI, pillar, influence, adapter, and sky-condition defaults and replaced host-TZ `new Date().getHours()` checks with `isCurrentSkyDiurnal(now)` (`NEW_YORK_OBSERVER`).
  - Decision `17` `inertia` alias consolidation implemented (`#1145`): `gravitationalInertia` (`Λ_k`), `inertialMassWeight` (`M̂_k`), `kineticResistance` (dual-emitting `@deprecated` wire `inertia` in v1), and `thermalCapacitanceRate` (`thermalChain.ts`).
  - Decision `20` stored model versioning implemented via idempotent `database/init/110-physics-model-version.sql` (`#1147` `6dc88457`, verified applied `117/117` on production Railway Postgres at `2026-12-09T17:35:44.215Z`; `physics_model_version VARCHAR(16)` nullable on `alchemical_constitutions` and `user_profiles`, where `NULL` = immutable legacy `v1.x` and `'esms-v2.0'` = Track B), shared `PhysicsModelVersion = "v1" | "esms-v2.0"` + `resolvePhysicsModelVersion` (`src/utils/physicsModelVersion.ts`, `backend/utils/physics_model_version.py`), and optional `physicsVersion` support on `NatalChart`, `RecipeReadModel` (`LocalRecipeService.ts`), and profile wire parsers.
- **Full Clean-Slate Cutover to Canonical `esms-v2.0` (`2026-12-10`, `v1` Retired):**
  - `resolvePhysicsModelVersion` / `resolve_physics_model_version` (`src/utils/physicsModelVersion.ts`, `backend/utils/physics_model_version.py`, `PhysicsModelVersionSchema`) now resolves unconditionally to `"esms-v2.0"` (`CANONICAL_PHYSICS_MODEL_VERSION = "esms-v2.0"`).
  - Core TS and Python entrypoints (`planetaryAlchemyMapping.ts`, `aspectCalculator.ts`, `aspectESMSEffects.ts`, `natalAlchemy.ts`, `planetaryFBD.ts`, `planetary_alchemy.py`, `aspect_esms_effects.py`, `natal_alchemy.py`) route unconditionally through `physicsV2` / `physics_v2`, with legacy `v1` branches and retired `esms_conformance.json` fixtures removed.
  - Ephemeris builders across TS and Python preserve `longitudeSpeed` and `distance` so `{8/7, 1, 6/7}` applying/separating kinematics and inverse-square/cube weights execute live.
  - Re-baselined `esmsOscillator.ts` (`587.9d`), `alchemicalConstitution.ts` (`ESMS_BASELINE`), `sacred-7-stats.ts` (`MONICA_POPULATION_SCALE["two-body"]`), `thermodynamicAffinity.ts`, `alchemicalSamples.json`, `snapshot-witness-baseline.json` (`100%` `checkWitnessSensitivity`), stamped all DB writers + `YIELD_WEIGHT_SCALE_VERSION` with `'esms-v2.0'`, and verified `scripts/backfillEsmsV2.ts --dry-run` across production Postgres (`5,672` profiles, `8` constitutions, `1` companion, `191` daily ephemeris rows, `1,113` recipes).
- **Implemented via Track B (`2026-12-09`, Versioned `esms-v2.0` TS + Python Engine Cutover):**
  - Modular `< 300`-line cross-runtime engine modules under `src/utils/physicsV2/*` (TS) and `backend/utils/physics_v2/*` (Python), wired via `resolvePhysicsModelVersion` into `planetaryAlchemyMapping.ts` / `planetary_alchemy.py`, `aspectCalculator.ts` / `aspect_esms_effects.py`, and `natalAlchemy.ts` / `natal_alchemy.py` with zero `"v1"` drift (`docs/physics/esms_conformance.json` `20/20` untouched).
  - Ships §1a dual-axis Moon (`{Spirit: 0, Essence: 1, Matter: 1, Substance: 0}`) + inverted Uranus (`diurnal: Matter`, `nocturnal: Essence`), Decisions `8, 15` `0.50` natal sign + `0.10` non-degenerate decan modulation (`0.06` Chaldean face-ruler sect element + `0.04` 36-decan ecliptic elemental cycle -> `24/24` pairwise-distinct decans 1, 2, and 3 across all 12 signs & both sects; `0.60` sign fallback for sign-only inputs), Decision `11` `{8/7, 1, 6/7}` applying-aspect kinematics, Open Problem `1` (Decision `13` susceptibility attribution), Open Problem `2` (Decisions `14, 19` 45-pair Gram-matrix synthesis/reinforcement + `10` archetypal overrides + `1e-6` channel floor routed into Decision `16` `R_fp`), and `docs/physics/esms_conformance_v2.json` (`27` golden charts verified within `<= 1e-12` in `esmsConformanceV2.test.ts` and `test_esms_conformance_v2.py`). No shared external bun package exists yet across sibling repos.

---

## Operator Rulings (2026-12-09) — Track A (v1-Safe) vs. Track B (`esms-v2.0`)

Splitting execution along the `physics_model_version` boundary allows immediate bug and residual fixes in **Track A** without churning stored v1 balances, the 20 v1 golden conformance charts (`docs/physics/esms_conformance.json`), or ~5,057 stored agent profiles before **Track B** activates under `"esms-v2.0"`.

### Track A — Immediate v1-Safe Fixes (IMPLEMENTED 2026-12-09 — Zero Golden-Chart or Stored-Balance Churn)

1. **Canonical `Λ = C` (`getGravitationalInertia`) — Ruled UNCLAMPED (Docs Closure):**
   `Λ_k = M̂_k · (r̄_k / r_k)²` remains canonically **unclamped**. In `chart_20_full_10_body_natal` (2026 distance minima), Venus at inferior conjunction (`r = 0.272806 AU` vs. `r̄ = 1.016214 AU`, `(r̄/r)² = 13.8759`, `M̂ = 0.3887`) reaches `Λ_Venus = 5.3942` (`5.3942×` mean Sun `1.0000`; `5.2140×` perihelion Sun `1.0346`), while Mars (`1.3190`) and Jupiter (`1.1047`) also exceed `1.0`. These surges represent real geocentric proximity alignments, keep `|ln(kalchm)| ≤ 16.9 ≪ 709` without overflow, and preserve the unclipped Venus-synodic waveform harmonics that anchor `src/utils/esmsOscillator.ts` (`ω = 2π / 586.125 rad/day`).

2. **`esmsCouplingGain` (`src/utils/astrology/geocentricVectors.ts`) — Dimensionless Relative-Distance Coupling:**
   Retire `ESMS_COUPLING_R2_FLOOR_AU2 = 0.01` and `1 / Math.max(|r|², 0.01)` (which permanently clamped the Moon at a flat gain of `100` while leaving other bodies in raw `AU⁻²`). Replace with dimensionless inverse-square relative-distance coupling matching §7 Option C:
   ```
   esmsCouplingGain(planet, r) = (r̄_planet / Math.max(|r|, 1e-9))²
   ```
   (with `r̄_Ascendant = 1` fallback when `r̄_planet` is absent). Blast radius is strictly isolated to `src/app/api/alchm-quantities/route.ts` (`vectorCircuit.esmsForce`) and its 2 characterization tests (`geocentricVectors.test.ts`, `esmsForce.route.test.ts`).

3. **Decision 2 (Drop Diurnal Default) — IMPLEMENTED Across Both Phases:**
   - **Phase 1 (Core Engine Signatures — `#1145`):** Removed `= true` / `= True` defaults from all 5 core TS/Python signatures (`calculateAlchemicalFromPlanetsDetailed`, `calculateAlchemicalFromPlanets`, and `aggregateEnhancedZodiacElementals` in `src/utils/planetaryAlchemyMapping.ts`; `calculate_alchemical_from_planets` in `backend/utils/planetary_alchemy.py`; `calculate_natal_alchemical_quantities` in `backend/utils/natal_alchemy.py`) and wired `resolveNatalSect` (`src/utils/astrology/natalSectResolver.ts`) into `triplicatePricing.ts`, `agentRecipePrewarm.ts`, and `DailyYieldService.ts`.
   - **Phase 2 (UI / Pillar / Context Helpers — Physics v2 Bridge):** Removed all 17 secondary `isDaytime = true` helper defaults (`alchemicalPillars.ts` ×5, `alchemicalPillarUtils.ts` ×3, `planetaryInfluences.ts` ×2, `RecommendationAdapter.ts` ×2, `defaults.ts`, `AlchemicalContext`, `useAlchemical.ts`, `skyConditionsService.ts`, `astrologyUtils.ts`) and replaced host-timezone `new Date().getHours()` checks with `isCurrentSkyDiurnal(now)` (`NEW_YORK_OBSERVER`).

4. **Decision 17 (`inertia` Alias Consolidation — IMPLEMENTED in `#1145`):**
   - Reserved `gravitationalInertia` exclusively for `Λ_k = M̂_k · (r̄_k / r_k)²` and `inertialMassWeight` for static log-mass `M̂_k`.
   - Renamed internal kinetics resistance (`1 + (Matter + Earth + Substance/2) × modifier` in `kinetics.ts`, `cookingMethodKinetics.ts`, `kineticCalculations.ts`) to `kineticResistance`, dual-emitting `@deprecated` wire `inertia` during v1 deprecation for `alchmKineticsWireParser.ts`.
   - Renamed baking nodal heat-capacity rate (`C_i / dtS` in `src/lib/baking/sim/thermalChain.ts:68`) to `thermalCapacitanceRate`.

5. **Decision 20 (Stored Model Versioning — IMPLEMENTED via Migration `110`):**
   Shipped idempotent `database/init/110-physics-model-version.sql` replicating Migration `75` (`75-yield-weight-scale-version.sql`): added nullable `physics_model_version VARCHAR(16)` (`NULL` = immutable legacy `v1.x`, `"esms-v2.0"` = v2) on `alchemical_constitutions` and `user_profiles`, added pure `resolvePhysicsModelVersion` (`src/utils/physicsModelVersion.ts`, `backend/utils/physics_model_version.py`), and added optional `physicsVersion` support on `NatalChart`, `RecipeReadModel`, and profile wire parsers.

### Track B — Versioned `esms-v2.0` Cutover (IMPLEMENTED 2026-12-09 — Gated Behind `physics_model_version = "esms-v2.0"`)

1. **Sect Table (`SYNTHESIS_MODEL.md` §1a vs. `ESMS_WAVE_FUNCTION_SPECIFICATION.md` §3):**
   - Stored `v1.x` records (`physics_model_version IS NULL`) remain immutable on the single-axis sect table (§3).
   - Under `"esms-v2.0"`, adopt **both** §1a changes together: **dual-axis Moon** (`{ Spirit: 0, Essence: 1, Matter: 1, Substance: 0 }` in both diurnal and nocturnal sects, making both luminaries sect-invariant) and **inverted Uranus** (`diurnal: Matter = 1`, `nocturnal: Essence = 1`).
   - *Canonical Weight Note:* `SYNTHESIS_MODEL.md` §1a quoted weights from the retired orbital-period scale (`Uranus = 0.9044`, `Moon = 0.2843`). On the live canonical inertial-mass scale (`inertialMassWeight`), actual mean weights are **`M̂_Uranus = 0.525052`** (below Saturn `0.613941`, ~half of Sun `1.000000`) and **`M̂_Moon = 0.190356`**.

2. **Decisions 8 & 15 (Non-Degenerate Decan Modulation of the 60/40 Elemental Spine):**
   Widen `aggregateEnhancedZodiacElementals` backward-compatibly to `Record<string, string | AlchemicalPlanetPosition>` (mirrored in `aggregate_enhanced_zodiac_elementals` / `aggregate_zodiac_elementals_v2`). Because modern Alan Leo triplicity-decanate sub-signs all share the natal sign's own element (`0/24` decan differentiation, collapsing `0.50 + 0.10` back to `0.60`), `"esms-v2.0"` splits the `0.10` decan weight recursively at the engine's `60/40` ratio whenever `degree` or `exactLongitude` is present: **`0.50` natal sign element + `0.06` Chaldean face-ruler sect element + `0.04` 36-decan ecliptic elemental cycle (`["Fire", "Earth", "Air", "Water"][(signIndex * 3 + decanIndex) % 4]`) + `0.40` planetary sect element** — producing **`24/24` pairwise-distinct decans 1, 2, and 3** across every sign and sect while degrading cleanly to `0.60` natal sign + `0.40` sect for sign-only inputs.

3. **Decision 11 (Applying-Aspect Bonus):**
   Inside `buildAspectsWithStrength` (`src/utils/aspectCalculator.ts`), invoke `computeAspectKinematics` (`src/utils/aspectKinematics.ts`, `STATIONARY_EPS = 1e-4` deg/day) whenever both bodies carry `longitudeSpeed`, multiplying cosine-bell strength by the `[DERIVED]` symmetric motion table from `src/utils/agentMonicaTwoBody.ts:527-542`:
   ```
   μ(motion) = 8/7 (applying) | 1 (stationary / exact) | 6/7 (separating)
   ```
   Degrades cleanly to `1.0` for static or sign-degree-only charts lacking `longitudeSpeed`.

4. **Open Problem 1 (Decision 13 — Self-Normalizing Susceptibility Attribution):**
   For an aspect between bodies `a` and `b` with gravitational inertias `Λ_a, Λ_b > 0` and 5-fold dignity multipliers `D_a, D_b` (defensively clamped `D_k ← max(D_k, 0.1)`):
   ```
   u_k = max(D_k, 0.1) / Λ_k
   α_{a ← (a,b)} = u_a / (u_a + u_b) = (D_a · Λ_b) / (D_a · Λ_b + D_b · Λ_a)
   α_{b ← (a,b)} = 1 − α_{a ← (a,b)}
   ```
   Dimensionless, strictly bounded in `(0, 1)`, and `α_a + α_b ≡ 1` identically.

5. **Open Problem 2 (Decisions 14 & 19 — Derived 45-Pair Gram Rule + Non-Negativity Clamp):**
   Let `s̄_k ∈ {0, 1}⁴` be body `k`'s `PLANETARY_ALCHEMY` synthesis signature in `[Spirit, Essence, Matter, Substance]ᵀ`, normalized to unit L1 norm `ŝ_k = s̄_k / ‖s̄_k‖₁`, and `s_k(sect) ∈ {0, 1}⁴` its active sectarian vector. Define shared-axis reinforcement `G_reinf` and cross-axis synthesis `G_syn` honoring the **Substance × Matter null** (`G_{M,Σ} = G_{Σ,M} = 0`):
   ```
   G_reinf = diag(3, 2, 1, 2)

           ⎡ 0    2.5  2.0  2.5 ⎤
   G_syn = ⎢ 2.5  0    1.5  2.0 ⎥
           ⎢ 2.0  1.5  0    0   ⎥
           ⎣ 2.5  2.0  0    0   ⎦
   ```
   With 5-major harmonic polarity `τ(A)` (`conjunction: +1`, `trine: +2/3`, `sextile: +1/3`, `square: −1/2`, `opposition: −1`), cosine-bell `κ(orb) = (1 + cos(π · |orb| / maxOrb)) / 2`, motion factor `μ ∈ {8/7, 1, 6/7}`, commensurability scale `η = 0.04` (median gross `‖Δ_{ab}‖₁ ≈ 0.047`, matching single-fold dignity `0.0468`), and `ARCHETYPAL_PAIR_OVERRIDES` (~10 hand-authored overrides such as New Moon depletion and Mars–Venus amplification):
   ```
   γ_{ab} = ŝ_aᵀ (G_reinf + G_syn) ŝ_b ∈ [0, 3]
   Δ_{ab}(A) = η · τ(A) · κ(orb) · μ · √(D_a · D_b) · γ_{ab} · (s_a(sect) + s_b(sect)) / 2
   ```
   **Non-Negativity Channel Clamp & Decision 16 Reconciliation Proof:** Because squares (`τ = −1/2`) and oppositions (`τ = −1`) emit negative `Δ_{ab}` up to `~0.167` K-units, a low-mass body (e.g., Pluto `M̂ = 0.1089`) absorbing multiple hard aspects could otherwise dip `≤ 0` and break `ln(kalchm)`. Clamp every channel `K_c ← max(K_c, 1e-6)` and route any clamped delta `(K_c^clamped − K_c^raw)` plus IEEE-754 rounding into Decision 16's explicit residual `R_fp`, guaranteeing `Σ parts + R_fp === total` bit-exact across all 4 axes.

Why this matters more than it looks: the free-body diagram's entire premise is
that the **element compass** and the **ESMS compass** are two independent
readings of one sky. Derive one from the other and the roses collapse — the
resultant vector silently becomes a re-plot of the element vector. The card
still renders. It still looks plausible. It means nothing. That is the same
failure mode as the shipped `Q 0.00` bug, wearing a different hat.

---

## The twenty decisions

### Core derivation

**1. ESMS source = planet identity × sect**, with continuous positional physics
layered on top (not replacing it). The lookup stays authoritative for *which
axes* a planet touches; physics modulates *how much*.

**2. Sect is binary and required everywhere.** No repo may default to day when
it lacks horizon data. Pentacles has **no sect concept at all** (control-checked:
`diurnal|nocturnal` matches only "semidiurnal arc" house math) and must acquire
one — see Open Problems.

**3. The grounding vessel is generalized and positional.** The Ascendant's flat
`{1,1,1,1}` becomes a function of its **degree, decan, and sign**. This is
load-bearing, not decorative: measured on a real ten-planet chart, the vessel
supplies **80% of day-chart Matter and 97% of Substance**. Drop it and a day
chart's Matter/Substance collapse while still looking plausible.

Generalizing it also gives non-natal hosts a legitimate anchor — a player's
deck, an agent's identity — rather than a hole.

**4–6, 9. Weight becomes real gravitation, with two distinct physical roles.**

This is the model's sharpest idea and it maps exactly onto what a free-body
diagram *is*:

| Term | Formula | Role |
|---|---|---|
| **Inertia** | `M / r²` | how hard this planet is to **move** |
| **Pull** | `M / r³` (tidal) | how hard it **acts on others** |

No blend constant, no fitted exponent — each term earns its place by doing a
different job. `r` is the **live geocentric distance**, per moment, so weight
responds to the actual sky (Mars at opposition is ~2.2× closer than at
conjunction — a ~10× swing under an inverse cube).

The tidal choice is not arbitrary: the Moon's tidal effect on Earth is **~2.2×
the Sun's**, which is the real measured ratio. Under plain `M/r²` the Sun would
outweigh the Moon ~179× and the Moon would effectively vanish.

⚠️ Live `r` needs a `distance` field. WTEN's position payload carries one;
Pentacles' Rust store does not.

**7. Dignity keeps two scales, and crossing them is forbidden.** ESMS scale
(±7/±10) and display/food scale (±1/±2) stay separate. Using the food scale on
an ESMS surface was a **real shipped bug**; enforce with a lint rule, not
discipline. PA's `(strength+5)/10` (Neutral = 0.5) **halves every neutral planet
and zeroes a fallen one** — isolate it, never rescale into it.

**8, 15. Granularity is sign + decan.** Pentacles already has `decans.js` and a
`natal_decan` table, so this unifies *toward* its existing strength. Elements
keep WTEN's 60% sign + 40% sect spine, **decan-modulated**.

### Aspects

**10–11. Cosine-bell falloff, and applying state modifies strength.**
`(1+cos(π·orb/maxOrb))/2`, multiplied by an applying bonus. An applying aspect
is building; a separating one is discharging. Strength therefore stops being a
pure function of orb — noted as a deliberate cost, since it makes drift testing
harder.

Both engines' applying/separating detection is **already correct** and uses a
signed model (WTEN's `signedOrb`, Pentacles' `signedDelta`). Do not "simplify"
either into differencing an unsigned orb — that inverts the verdict near exact,
precisely where aspects matter most.

**12. Aspect universe = ten planets + Ascendant.** Nodes, MC and Chiron carry no
ESMS, so an aspect to them is a phantom force. Pentacles must drop Chiron from
aspects (it may keep it for display). This exclusion is why `"North Node"`
leaking past a misspelled filter was a real bug.

**13. Aspect effects split by inverse inertia AND dignity**, as a composite
**self-normalizing** function (shares sum to 1, which is what keeps decision 16
satisfiable).

`F = ma → a = F/m`: the same aspect moves the Moon far more than it moves
Saturn. This replaces an arbitrary 50/50 with the model's own physics — and it
reframes the card honestly, because the resultant becomes an **acceleration**,
not a force.

**14, 19. Full 45-pair coverage, derived rather than transcribed.** The goal is
every planet pair (not today's privileged four), achieved by an **interaction
rule** computed from the two planets' ESMS signatures + aspect type, with
hand-authored overrides only for archetypally specific pairs (New Moon
depletion, Mars–Venus). ~10 exceptions instead of 540 hand-entered values that
would drift and could not be tested.

### Downstream

**17. Thermodynamics stay** (heat, entropy, reactivity, gregsEnergy, kalchm,
monica) — **but "inertia" must be reconciled.** The word currently means three
different things in one engine:

- `reactivity`'s `Earth²` floor
- kinetics' `1 + Matter + Earth + Substance/2`
- and now gravitational `M/r²`

Three definitions of one word in one system is exactly the confusion that
produced the ESMS/element collapse. Pick one meaning; rename the others.

**18. Kinetics unify into the shared engine** — merging toward the *better*
implementation, not automatically WTEN's. AlchmAgentsETH's `alchemical-kinetics.ts`
already thinks in `ForceVector` terms, which is the FBD's own vocabulary.

**16. The reconciliation invariant is absolutely binding.**

```
Σ parts + residual === total     (all four axes, day AND night)
```

Verified bit-exact (`0.00e+0`) on live positions today. Every new layer must be
expressible as an additive decomposition with an explicit residual. **If a
feature cannot satisfy it, the feature changes — not the invariant.** This is
what makes the model falsifiable rather than merely plausible, and it is the
guard that caught the bug where every card read `Q 0.00`.

**20. The model is versioned, and every stored value carries its version.** Old
values stay readable and comparable; new reads recompute. This makes the cutover
reversible, lets a golden fixture pin each version's behaviour, and — critically
— lets **Pentacles' minted decks stay on v1** while display and physics move to
v2. Deck minting hashes `p.dignity`, so an unversioned cutover would **re-mint
every player's deck**: a gameplay change wearing a UI change's clothes.

### Distribution and drift

- **Packaging: bun.** WTEN and AlchmAgentsETH both run bun, so `bun build` emits
  the package and `bun link` covers local development. Pentacles is a Vite MPA
  with **zero `.ts` under `src/`** outside generated bindings, so it consumes a
  pre-built ESM artifact, not TS source.
- **Drift guard: shared conformance suite + golden fixture.** One fixed chart,
  day and night, snapshotting all ten cards' `esms`, `dignity.multiplier`,
  `physics.alchmWeight` and `resultant.angleDeg`. Cross-repo drift becomes a diff
  instead of a debugging session. The existing suite is runner-agnostic —
  verified zero jest-specific dependencies, so it runs under vitest, bun test or
  plain node.

---

## Open problems — status after 2026-12-09 rulings

Items 1, 2, 4, and 7 are now **IMPLEMENTED IN WTEN** (`2026-12-09`, pinned by `docs/physics/esms_conformance_v2.json`); items 3, 5, and 6 remain open for cross-repo package rollout:

1. **Composite self-normalizing attribution function (13) — IMPLEMENTED (2026-12-09, Track B):**
   `u_k = max(D_k, 0.1) / Λ_k`, `α_{a ← (a,b)} = (D_a · Λ_b) / (D_a · Λ_b + D_b · Λ_a)`, `α_{b ← (a,b)} = 1 − α_{a ← (a,b)}`. Preserves Decision 16 bit-exactness (`src/utils/physicsV2/gramMatrixAndOverridesV2.ts`, `backend/utils/physics_v2/gram_matrix_and_overrides_v2.py`).

2. **Pair-interaction rule (19) — IMPLEMENTED (2026-12-09, Track B):**
   Gram-matrix reinforcement + synthesis `γ_{ab} = ŝ_aᵀ (G_reinf + G_syn) ŝ_b` with `G_{M,Σ} = G_{Σ,M} = 0`, 5-major polarity `τ(A)`, `η = 0.04`, `10` `ARCHETYPAL_PAIR_OVERRIDES`, and `K_c ← max(K_c, 1e-6)` non-negativity clamp routed into `R_fp` (`src/utils/physicsV2/engineV2.ts`, `backend/utils/physics_v2/engine_v2.py`).

3. **The positional vessel function (3) — STILL OPEN for generalized per-body `SYNTHESIS_MODEL.md` §7.** WTEN ships `calculatePositionalAscendantVessel` for the Ascendant (`planetaryAlchemyMapping.ts:437-470`); generalizing degree/14-pillar vessel modulation to all bodies without collapsing day-chart Matter/Substance awaits `esms-v2.0` package calibration.

4. **"Inertia" disambiguation (17) — IMPLEMENTED (2026-12-09, Track A `#1145`):**
   `gravitationalInertia` (`Λ_k`), `inertialMassWeight` (`M̂_k`), `kineticResistance` (dual-emitting wire `inertia` in v1), and `thermalCapacitanceRate` (baking).

5. **Pentacles cannot supply sect, an Ascendant, or live distance — STILL OPEN (cross-repo).** Its Rust store keeps `arc_minutes: u16` — one arc-minute granularity, while the card's ruler runs at 4px/arcmin. Decisions 2, 3 and 6 all assume data it does not have. Either its `server/src/chart.rs` grows those fields, or Pentacles renders a payload computed elsewhere.

6. **PlanetaryAgents' call graph is untraced — STILL OPEN (cross-repo).** ≥5 live ESMS/dignity sources; nobody has established which feed rendered surfaces. Until that map exists, any migration there risks two contradictory ESMS readouts on one page.

7. **Stored value migration & versioning (20) — IMPLEMENTED & PROMOTED TO SOLE CANONICAL VERSION (`2026-12-10`):**
   Migration `110-physics-model-version.sql` (`117/117` in prod), `CANONICAL_PHYSICS_MODEL_VERSION = "esms-v2.0"` across TS/Python/DB writers/`YIELD_WEIGHT_SCALE_VERSION`, and idempotent `scripts/backfillEsmsV2.ts` (`--dry-run` verified cleanly; `--apply` executed post-merge).

---

## Sequencing

1. Close open problems 1–4 (they are pure design; no repo blocks them).
2. Build the shared package with the conformance suite + golden fixture **first**.
   Watch it fail against every current engine — that failure is the honest baseline.
3. Land it in **AlchmAgentsETH**, which already vendors the v1 engine and has the
   drift tripwire wired (`test/alchm-fbd/sharedAncestry.test.ts`).
4. Trace PA's call graph, then migrate PA.
5. Pentacles last, and only after deciding open problem 5.

## Provenance

Every "current state" claim was verified by opening the cited file on
2026-07-20. Claims marked ⚠️ are unverified. Do not transcribe from comments —
WTEN's own sect-element header disagreed with its own code for four planets
until PR #623, and two comments misreported the Moon's weight as 0.17 (it is
0.284; 0.17 is *Mercury's mass* weight, copied between two different scales).
Read the code, run the numbers.
