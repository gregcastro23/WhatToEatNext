/**
 * Guards the geocentric distance fallback.
 *
 * `positionVec` used to resolve a missing distance to a flat 1 AU for every
 * body. That is an invented geometry, not a neutral default: it placed Pluto at
 * Earth's own orbital radius, ~35x too close, and the error flowed into both the
 * position vector and the chain-rule velocity that scales with `r`.
 *
 * It was the LIVE path, not an edge case — no stored natal chart in production
 * carries a distance on any planet (0 of 75 measured 2026-08-03), because
 * `calculateNatalChart` emits `{name, sign, position}` only.
 */

import { describe, expect, it } from "@jest/globals";

import {
  ESMS_COUPLING_MIN_RANGE_AU,
  esmsCouplingGain,
  magnitude,
  positionVec,
  resolveGeocentricDistanceAu,
} from "@/utils/astrology/geocentricVectors";
import { PLANET_MEAN_GEOCENTRIC_AU } from "@/utils/planetaryAlchemyMapping";

/** The shape every stored chart actually has: longitude, no distance. */
const NO_DISTANCE = { exactLongitude: 300.25, isRetrograde: false };

describe("resolveGeocentricDistanceAu", () => {
  it("falls back to Pluto's own mean range, not 1 AU", () => {
    // The regression this file exists for. Expectations are read from the
    // table rather than hardcoded, so the pin round-trips from its basis.
    const r = resolveGeocentricDistanceAu("Pluto", NO_DISTANCE);
    expect(r).toBe(PLANET_MEAN_GEOCENTRIC_AU.Pluto);
    expect(r).toBeGreaterThan(35);
    expect(r).not.toBe(1);
  });

  it("falls back to each body's own mean range", () => {
    for (const [planet, rBar] of Object.entries(PLANET_MEAN_GEOCENTRIC_AU)) {
      expect(resolveGeocentricDistanceAu(planet, NO_DISTANCE)).toBe(rBar);
    }
  });

  it("prefers a real supplied distance over the mean", () => {
    expect(
      resolveGeocentricDistanceAu("Pluto", { ...NO_DISTANCE, distance: 30.7389 }),
    ).toBeCloseTo(30.7389, 6);
  });

  it("rejects a non-positive distance rather than collapsing to the origin", () => {
    // `toFinite` passes a literal 0 straight through, so finiteness alone is not
    // enough of a guard — 0 AU is impossible for every body here and would send
    // the 1/r^2 coupling to its clamp.
    for (const bad of [0, -1, Number.NaN, undefined, null, "nonsense"]) {
      expect(
        resolveGeocentricDistanceAu("Pluto", { ...NO_DISTANCE, distance: bad }),
      ).toBe(PLANET_MEAN_GEOCENTRIC_AU.Pluto);
    }
  });

  it("uses unit radius only for bodies with no distance concept", () => {
    // The Ascendant is a chart angle, not an orbiting body — it has no entry in
    // the mean-distance table, the same special case getGravitationalInertia
    // applies when rBar is undefined.
    expect(PLANET_MEAN_GEOCENTRIC_AU.Ascendant).toBeUndefined();
    expect(resolveGeocentricDistanceAu("Ascendant", NO_DISTANCE)).toBe(1);
    expect(resolveGeocentricDistanceAu("NotABody", NO_DISTANCE)).toBe(1);
  });
});

describe("positionVec", () => {
  it("places a distance-less Pluto at its mean range, not 1 AU", () => {
    const { r } = positionVec("Pluto", NO_DISTANCE);
    expect(magnitude(r)).toBeCloseTo(PLANET_MEAN_GEOCENTRIC_AU.Pluto, 9);
    // The pre-fix behaviour, stated explicitly so a revert cannot pass quietly.
    expect(magnitude(r)).not.toBeCloseTo(1, 3);
  });

  it("separates the outer planets instead of stacking them on one shell", () => {
    // Under the old fallback every body sat at |r| = 1, so the whole solar
    // system collapsed onto a single sphere and the 1/r^2 coupling was uniform.
    const radii = ["Moon", "Sun", "Mars", "Jupiter", "Saturn", "Neptune", "Pluto"].map(
      (p) => magnitude(positionVec(p, NO_DISTANCE).r),
    );
    for (let i = 1; i < radii.length; i++) {
      expect(radii[i]).toBeGreaterThan(radii[i - 1]);
    }
    expect(new Set(radii.map((v) => v.toFixed(6))).size).toBe(radii.length);
  });

  it("normalizes coupling to 1.0 when a body sits at its mean fallback range", () => {
    const coupling = (planet: string): number =>
      esmsCouplingGain(planet, positionVec(planet, NO_DISTANCE).r);
    expect(coupling("Pluto")).toBeCloseTo(1, 12);
    expect(coupling("Sun")).toBeCloseTo(1, 12);
    expect(coupling("Moon")).toBeCloseTo(1, 12);
  });

  it("scales the chain-rule velocity by the corrected range too", () => {
    // The defect corrupted velocity as well as position: every term except the
    // radial one carries a factor of r.
    const moving = { ...NO_DISTANCE, longitudeSpeed: 0.01 };
    const v = positionVec("Pluto", moving).v;
    const expected = PLANET_MEAN_GEOCENTRIC_AU.Pluto * 0.01 * (Math.PI / 180);
    expect(magnitude(v)).toBeCloseTo(expected, 9);
  });

  it("keeps a zero radial rate neutral rather than inventing one", () => {
    // distanceSpeed's 0 default is a genuine neutral, unlike the distance one:
    // it drops the rDot terms and leaves the body moving tangentially.
    const still = positionVec("Pluto", NO_DISTANCE);
    expect(magnitude(still.v)).toBe(0);
    const radial = positionVec("Pluto", { ...NO_DISTANCE, distanceSpeed: 0.5 });
    expect(magnitude(radial.v)).toBeCloseTo(0.5, 9);
  });
});

/**
 * Dimensionless inverse-square relative-distance coupling `(r̄_k / max(|r_k|, 1e-9))^2`
 * (`docs/physics/UNIFIED_PHYSICS_MODEL.md`, Track A ruling 2026-12-09).
 */
describe("esmsCouplingGain", () => {
  const MEAN = PLANET_MEAN_GEOCENTRIC_AU;
  const meanAu = (planet: string): number => {
    const au = MEAN[planet];
    if (au === undefined) throw new Error(`no mean geocentric range for ${planet}`);
    return au;
  };
  const gainAtMean = (planet: string): number =>
    esmsCouplingGain(planet, positionVec(planet, NO_DISTANCE).r);

  it("evaluates to exactly 1.0 at every body's mean geocentric distance", () => {
    for (const planet of Object.keys(MEAN)) {
      expect(gainAtMean(planet)).toBeCloseTo(1, 12);
    }
    expect(esmsCouplingGain("Ascendant", { x: 1, y: 0, z: 0 })).toBe(1);
    expect(esmsCouplingGain("NotABody", { x: 0, y: 0, z: 0 })).toBe(1);
  });

  it("modulates the Moon naturally across perigee and apogee (~0.79–1.16) instead of clamping at 100", () => {
    // 2026 perigee from esms_conformance_v2.json (0.002384073736896684 AU) and
    // extreme lunar apogee (~0.002718 AU / 406,700 km).
    const perigeeAu = 0.002384073736896684;
    const apogeeAu = 0.002718;
    const rBar = meanAu("Moon");

    const perigeeGain = esmsCouplingGain(
      "Moon",
      positionVec("Moon", { exactLongitude: 10, distance: perigeeAu }).r,
    );
    const apogeeGain = esmsCouplingGain(
      "Moon",
      positionVec("Moon", { exactLongitude: 10, distance: apogeeAu }).r,
    );

    expect(perigeeGain).toBeCloseTo((rBar / perigeeAu) ** 2, 12);
    expect(apogeeGain).toBeCloseTo((rBar / apogeeAu) ** 2, 12);
    expect(perigeeGain).toBeGreaterThan(1);
    expect(perigeeGain).toBeLessThan(1.17);
    expect(apogeeGain).toBeLessThan(1);
    expect(apogeeGain).toBeGreaterThan(0.79);
  });

  it("scales inverse-square relative to each body's own mean range", () => {
    // Venus at 2026 inferior conjunction (0.27280624709386586 AU) amplifies ~13.88x.
    const venusMinAu = 0.27280624709386586;
    const venusGain = esmsCouplingGain(
      "Venus",
      positionVec("Venus", { exactLongitude: 45, distance: venusMinAu }).r,
    );
    expect(venusGain).toBeCloseTo((meanAu("Venus") / venusMinAu) ** 2, 10);
    expect(venusGain).toBeGreaterThan(13.8);
  });

  it("guards a collapsed zero-length vector at 1e-9 AU without returning Infinity or NaN", () => {
    expect(ESMS_COUPLING_MIN_RANGE_AU).toBe(1e-9);
    const zeroGain = esmsCouplingGain("Moon", { x: 0, y: 0, z: 0 });
    expect(Number.isFinite(zeroGain)).toBe(true);
    expect(zeroGain).toBeCloseTo((meanAu("Moon") / 1e-9) ** 2, 4);
  });
});
