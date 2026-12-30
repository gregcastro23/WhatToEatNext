import {
  getPlanetSymbol,
  getZodiacAbbrev,
  resolvePlanetLongitude,
  spreadCircularAngles,
  toChartZodiacSign,
} from "../chartRendering";

function circularGapDeg(a: number, b: number): number {
  const diff = Math.abs((((a - b) % 360) + 360) % 360);
  return diff > 180 ? 360 - diff : diff;
}

describe("toChartZodiacSign", () => {
  it("normalizes mixed-case valid signs to canonical lowercase ZodiacSignType", () => {
    expect(toChartZodiacSign("Leo")).toBe("leo");
    expect(toChartZodiacSign("SCORPIO")).toBe("scorpio");
    expect(toChartZodiacSign("pisces")).toBe("pisces");
  });

  it("falls back to aries for missing or unknown values", () => {
    expect(toChartZodiacSign(undefined)).toBe("aries");
    expect(toChartZodiacSign(null)).toBe("aries");
    expect(toChartZodiacSign(42)).toBe("aries");
    expect(toChartZodiacSign("ophiuchus")).toBe("aries");
  });
});

describe("getPlanetSymbol", () => {
  it("returns astronomical glyphs for all ten classical/outer planets", () => {
    expect(getPlanetSymbol("Sun")).toBe("☉");
    expect(getPlanetSymbol("Moon")).toBe("☽");
    expect(getPlanetSymbol("Mercury")).toBe("☿");
    expect(getPlanetSymbol("Venus")).toBe("♀");
    expect(getPlanetSymbol("Mars")).toBe("♂");
    expect(getPlanetSymbol("Jupiter")).toBe("♃");
    expect(getPlanetSymbol("Saturn")).toBe("♄");
    expect(getPlanetSymbol("Uranus")).toBe("♅");
    expect(getPlanetSymbol("Neptune")).toBe("♆");
    expect(getPlanetSymbol("Pluto")).toBe("♇");
  });
});

describe("getZodiacAbbrev", () => {
  it("returns 3-letter uppercase sign abbreviations", () => {
    expect(getZodiacAbbrev("aries")).toBe("ARI");
    expect(getZodiacAbbrev("capricorn")).toBe("CAP");
    expect(getZodiacAbbrev("pisces")).toBe("PIS");
  });
});

describe("resolvePlanetLongitude", () => {
  it("uses normalized exactLongitude when valid", () => {
    expect(
      resolvePlanetLongitude({
        sign: "capricorn",
        degree: 7,
        minute: 14,
        exactLongitude: 277.23,
      }),
    ).toBeCloseTo(277.23, 2);
  });

  it("falls back to sign + degree + minute when exactLongitude is absent or placeholder 0", () => {
    expect(
      resolvePlanetLongitude({
        sign: "capricorn",
        degree: 7,
        minute: 30,
        exactLongitude: 0,
      }),
    ).toBeCloseTo(277.5, 2);
    expect(
      resolvePlanetLongitude({
        sign: "taurus",
        degree: 10,
        minutes: 15,
      }),
    ).toBeCloseTo(40.25, 2);
  });
});

describe("spreadCircularAngles", () => {
  it("handles empty and single-planet inputs", () => {
    expect(spreadCircularAngles([])).toEqual([]);
    const single = spreadCircularAngles([{ key: "Sun", trueLongitude: 375 }]);
    expect(single).toHaveLength(1);
    expect(single[0]?.displayLongitude).toBeCloseTo(15, 2);
    expect(single[0]?.radialTier).toBe(0);
  });

  it("separates conjunct planets in Capricorn", () => {
    const out = spreadCircularAngles(
      [
        { key: "Sun", trueLongitude: 280 },
        { key: "Mercury", trueLongitude: 281 },
      ],
      12,
    );
    expect(out).toHaveLength(2);
    const first = out[0];
    const second = out[1];
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    if (first && second) {
      expect(circularGapDeg(first.displayLongitude, second.displayLongitude)).toBeGreaterThanOrEqual(11.5);
    }
  });

  it("handles wrap-around across 359° Pisces and 1° Aries", () => {
    const out = spreadCircularAngles(
      [
        { key: "Neptune", trueLongitude: 359 },
        { key: "Saturn", trueLongitude: 1 },
      ],
      12,
    );
    expect(out).toHaveLength(2);
    const first = out[0];
    const second = out[1];
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    if (first && second) {
      expect(circularGapDeg(first.displayLongitude, second.displayLongitude)).toBeGreaterThanOrEqual(11.5);
    }
  });

  it("preserves cyclic ecliptic order and separation for 5 planets clustered across the 359°/0° boundary", () => {
    const out = spreadCircularAngles(
      [
        { key: "P1", trueLongitude: 357 },
        { key: "P2", trueLongitude: 358.8 },
        { key: "P3", trueLongitude: 359.7 },
        { key: "P4", trueLongitude: 0.6 },
        { key: "P5", trueLongitude: 2.4 },
      ],
      12,
    );

    expect(out).toHaveLength(5);
    const orderedByAngle = [...out].sort((a, b) => a.displayLongitude - b.displayLongitude);

    // Every adjacent circular gap (including the wrap seam) must stay >= 11.5°
    for (let i = 0; i < orderedByAngle.length; i++) {
      const curr = orderedByAngle[i];
      const next = orderedByAngle[(i + 1) % orderedByAngle.length];
      expect(curr).toBeDefined();
      expect(next).toBeDefined();
      if (curr && next) {
        expect(circularGapDeg(curr.displayLongitude, next.displayLongitude)).toBeGreaterThanOrEqual(11.5);
      }
    }

    // Cyclic order must match P1 -> P2 -> P3 -> P4 -> P5 with zero crossover
    const p1Idx = orderedByAngle.findIndex((entry) => entry.item.key === "P1");
    expect(p1Idx).toBeGreaterThanOrEqual(0);
    const cyclicKeys = orderedByAngle.map(
      (_, k) => orderedByAngle[(p1Idx + k) % orderedByAngle.length]?.item.key,
    );
    expect(cyclicKeys).toEqual(["P1", "P2", "P3", "P4", "P5"]);
  });
});
