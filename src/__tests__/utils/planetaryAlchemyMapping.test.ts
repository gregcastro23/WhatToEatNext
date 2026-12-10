/**
 * Tests for planetaryAlchemyMapping.ts — the authoritative ESMS calculation module.
 *
 * This is the single most critical module in the recommendation engine:
 * it derives Spirit, Essence, Matter, Substance from planetary positions.
 */
import {
  PLANETARY_ALCHEMY,
  ZODIAC_ELEMENTS,
  calculateAlchemicalFromPlanets,
  aggregateZodiacElementals,
  aggregateEnhancedZodiacElementals,
  getDominantAlchemicalProperty,
  getDominantElement,
  isSectDiurnal,
  getPlanetarySectElement,
  getSectElements,
  PLANETARY_SECTARIAN_ELEMENTS,
  getZodiacQuality,
  getCurrentPlanetaryContribution,
  validatePlanetaryPositions,
} from "@/utils/planetaryAlchemyMapping";

// ---------------------------------------------------------------------------
// Constants validation
// ---------------------------------------------------------------------------

describe("PLANETARY_ALCHEMY constant", () => {
  it("contains all 10 planets", () => {
    const expected = [
      "Sun", "Moon", "Mercury", "Venus", "Mars",
      "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto",
    ];
    for (const planet of expected) {
      expect(PLANETARY_ALCHEMY).toHaveProperty(planet);
    }
  });

  it("matches the authoritative values from CLAUDE.md spec", () => {
    expect(PLANETARY_ALCHEMY.Sun).toEqual({ Spirit: 1, Essence: 0, Matter: 0, Substance: 0 });
    expect(PLANETARY_ALCHEMY.Moon).toEqual({ Spirit: 0, Essence: 1, Matter: 1, Substance: 0 });
    expect(PLANETARY_ALCHEMY.Mercury).toEqual({ Spirit: 1, Essence: 0, Matter: 0, Substance: 1 });
    expect(PLANETARY_ALCHEMY.Venus).toEqual({ Spirit: 0, Essence: 1, Matter: 1, Substance: 0 });
    expect(PLANETARY_ALCHEMY.Mars).toEqual({ Spirit: 0, Essence: 1, Matter: 1, Substance: 0 });
    expect(PLANETARY_ALCHEMY.Jupiter).toEqual({ Spirit: 1, Essence: 1, Matter: 0, Substance: 0 });
    expect(PLANETARY_ALCHEMY.Saturn).toEqual({ Spirit: 1, Essence: 0, Matter: 1, Substance: 0 });
    expect(PLANETARY_ALCHEMY.Uranus).toEqual({ Spirit: 0, Essence: 1, Matter: 1, Substance: 0 });
    expect(PLANETARY_ALCHEMY.Neptune).toEqual({ Spirit: 0, Essence: 1, Matter: 0, Substance: 1 });
    expect(PLANETARY_ALCHEMY.Pluto).toEqual({ Spirit: 0, Essence: 1, Matter: 1, Substance: 0 });
  });
});

describe("ZODIAC_ELEMENTS constant", () => {
  it("maps all 12 zodiac signs to correct elements", () => {
    expect(ZODIAC_ELEMENTS.Aries).toBe("Fire");
    expect(ZODIAC_ELEMENTS.Taurus).toBe("Earth");
    expect(ZODIAC_ELEMENTS.Gemini).toBe("Air");
    expect(ZODIAC_ELEMENTS.Cancer).toBe("Water");
    expect(ZODIAC_ELEMENTS.Leo).toBe("Fire");
    expect(ZODIAC_ELEMENTS.Virgo).toBe("Earth");
    expect(ZODIAC_ELEMENTS.Libra).toBe("Air");
    expect(ZODIAC_ELEMENTS.Scorpio).toBe("Water");
    expect(ZODIAC_ELEMENTS.Sagittarius).toBe("Fire");
    expect(ZODIAC_ELEMENTS.Capricorn).toBe("Earth");
    expect(ZODIAC_ELEMENTS.Aquarius).toBe("Air");
    expect(ZODIAC_ELEMENTS.Pisces).toBe("Water");
  });

  it("has exactly 3 Fire, 3 Water, 3 Earth, 3 Air signs", () => {
    const counts = { Fire: 0, Water: 0, Earth: 0, Air: 0 };
    for (const element of Object.values(ZODIAC_ELEMENTS)) {
      counts[element]++;
    }
    expect(counts).toEqual({ Fire: 3, Water: 3, Earth: 3, Air: 3 });
  });
});

// ---------------------------------------------------------------------------
// calculateAlchemicalFromPlanets
// ---------------------------------------------------------------------------

describe("calculateAlchemicalFromPlanets", () => {
  it("derives dignity and aspects from longitude-bearing positions on the inertial mass scale", () => {
    const result = calculateAlchemicalFromPlanets(
      {
        Sun: { sign: "aries", degree: 0, exactLongitude: 0 },
        Moon: { sign: "cancer", degree: 0, exactLongitude: 90 },
      },
      true,
    );

    // 5-fold dignity, diurnal:
    //   Sun 0° aries  — exaltation +4, Fire day triplicity +3 = +7 → ×1.14
    //   Moon 0° cancer — domicile +5, Water participating triplicity +3 = +8 → ×1.16
    // Both are applied before the exact Sun–Moon square, which contributes
    // −0.1 Spirit. Under the previous sign-level scale these were ×1.07 and
    // ×1.10, giving Spirit 0.9700000000000001 / Essence 0.10939121418131065;
    // triplicity is the new fold that moved them.
    expect(result).toEqual({
      Spirit: 1.0250043479082798,
      Essence: 0.10581690104493444,
      Matter: 0.45080385732009565,
      Substance: 1e-6,
    });
  });

  it("does not annihilate Pluto", () => {
    const result = calculateAlchemicalFromPlanets({ Pluto: "Aquarius" }, false);
    expect(result.Matter).toBeGreaterThan(0.1);
  });

  it("canonicalizes lowercase body keys from astronomy adapters", () => {
    const capitalized = calculateAlchemicalFromPlanets(
      {
        Sun: { sign: "aries", degree: 0, exactLongitude: 0 },
        Moon: { sign: "cancer", degree: 0, exactLongitude: 90 },
      },
      true,
    );
    const lowercase = calculateAlchemicalFromPlanets(
      {
        sun: { sign: "aries", degree: 0, exactLongitude: 0 },
        moon: { sign: "cancer", degree: 0, exactLongitude: 90 },
      },
      true,
    );

    expect(lowercase).toEqual(capitalized);
  });

  it("returns non-negative ESMS values for valid positions", () => {
    const positions = {
      Sun: "Gemini",
      Moon: "Leo",
      Mercury: "Taurus",
    };
    const result = calculateAlchemicalFromPlanets(positions, true);
    expect(result.Spirit).toBeGreaterThanOrEqual(0);
    expect(result.Essence).toBeGreaterThanOrEqual(0);
    expect(result.Matter).toBeGreaterThanOrEqual(0);
    expect(result.Substance).toBeGreaterThanOrEqual(0);
  });

  it("returns zeroes for an empty positions object", () => {
    const result = calculateAlchemicalFromPlanets({}, true);
    expect(result).toEqual({ Spirit: 1e-6, Essence: 1e-6, Matter: 1e-6, Substance: 1e-6 });
  });

  it("skips unknown planet names without crashing", () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const result = calculateAlchemicalFromPlanets({ Vulcan: "Aries" }, true);
    expect(result).toEqual({ Spirit: 1e-6, Essence: 1e-6, Matter: 1e-6, Substance: 1e-6 });
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("Vulcan"), "");
    errorSpy.mockRestore();
  });

  it("produces higher Spirit from Sun-heavy charts", () => {
    // Sun contributes Spirit=1; Moon contributes Essence+Matter
    const sunOnly = calculateAlchemicalFromPlanets({ Sun: "Aries" }, true);
    const moonOnly = calculateAlchemicalFromPlanets({ Moon: "Cancer" }, true);
    expect(sunOnly.Spirit).toBeGreaterThan(moonOnly.Spirit);
  });

  it("accumulates contributions from multiple planets", () => {
    const onePlanet = calculateAlchemicalFromPlanets({ Sun: "Leo" }, true);
    const twoPlanets = calculateAlchemicalFromPlanets({ Sun: "Leo", Jupiter: "Sagittarius" }, true);
    // Jupiter diurnal adds Spirit, so Spirit should be higher
    expect(twoPlanets.Spirit).toBeGreaterThan(onePlanet.Spirit);

    // Test nocturnal where Jupiter adds Essence
    const onePlanetNight = calculateAlchemicalFromPlanets({ Sun: "Leo" }, false);
    const twoPlanetsNight = calculateAlchemicalFromPlanets({ Sun: "Leo", Jupiter: "Sagittarius" }, false);
    expect(twoPlanetsNight.Essence).toBeGreaterThan(onePlanetNight.Essence);
  });
});

// ---------------------------------------------------------------------------
// aggregateZodiacElementals
// ---------------------------------------------------------------------------

describe("aggregateZodiacElementals", () => {
  it("returns normalized values that sum to 1.0", () => {
    const positions = {
      Sun: "Gemini",
      Moon: "Leo",
      Mercury: "Taurus",
      Venus: "Gemini",
      Mars: "Aries",
    };
    const result = aggregateZodiacElementals(positions);
    const sum = result.Fire + result.Water + result.Earth + result.Air;
    expect(sum).toBeCloseTo(1.0, 5);
  });

  it("returns balanced 0.25 each for empty positions", () => {
    const result = aggregateZodiacElementals({});
    expect(result).toEqual({ Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 });
  });

  it("all-Fire positions give Fire > 0.5", () => {
    // Aries, Leo, Sagittarius are all Fire signs
    const result = aggregateZodiacElementals({
      Sun: "Aries",
      Moon: "Leo",
      Mercury: "Sagittarius",
    });
    expect(result.Fire).toBeGreaterThan(0.5);
    expect(result.Water).toBe(0);
    expect(result.Earth).toBe(0);
    expect(result.Air).toBe(0);
  });

  it("warns and skips unknown zodiac signs", () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const result = aggregateZodiacElementals({ Sun: "InvalidSign" });
    expect(errorSpy).toHaveBeenCalled();
    // Falls back to balanced
    expect(result).toEqual({ Fire: 0.25, Water: 0.25, Earth: 0.25, Air: 0.25 });
    errorSpy.mockRestore();
  });

  it("treats lowercase ZodiacSignType identically to Title Case signs in basic and enhanced aggregations", () => {
    const lower = {
      Sun: "cancer",
      Moon: "scorpio",
      Mercury: "pisces",
      Venus: "cancer",
      Mars: "scorpio",
    };
    const title = {
      Sun: "Cancer",
      Moon: "Scorpio",
      Mercury: "Pisces",
      Venus: "Cancer",
      Mars: "Scorpio",
    };

    expect(aggregateZodiacElementals(lower)).toEqual(aggregateZodiacElementals(title));
    expect(aggregateZodiacElementals(lower).Water).toBeCloseTo(1.0, 5);
    expect(aggregateEnhancedZodiacElementals(lower, true)).toEqual(
      aggregateEnhancedZodiacElementals(title, true),
    );
    expect(aggregateEnhancedZodiacElementals(lower, false)).toEqual(
      aggregateEnhancedZodiacElementals(title, false),
    );
    expect(getDominantElement(aggregateEnhancedZodiacElementals(lower, true))).toBe("Water");
  });
});

// ---------------------------------------------------------------------------
// getDominantAlchemicalProperty / getDominantElement
// ---------------------------------------------------------------------------

describe("getDominantAlchemicalProperty", () => {
  it("returns the property with the highest value", () => {
    expect(getDominantAlchemicalProperty({ Spirit: 5, Essence: 3, Matter: 2, Substance: 1 })).toBe("Spirit");
    expect(getDominantAlchemicalProperty({ Spirit: 1, Essence: 8, Matter: 2, Substance: 1 })).toBe("Essence");
    expect(getDominantAlchemicalProperty({ Spirit: 0, Essence: 0, Matter: 10, Substance: 0 })).toBe("Matter");
    expect(getDominantAlchemicalProperty({ Spirit: 0, Essence: 0, Matter: 0, Substance: 5 })).toBe("Substance");
  });
});

describe("getDominantElement", () => {
  it("returns the element with the highest value", () => {
    expect(getDominantElement({ Fire: 0.5, Water: 0.2, Earth: 0.2, Air: 0.1 })).toBe("Fire");
    expect(getDominantElement({ Fire: 0.1, Water: 0.6, Earth: 0.2, Air: 0.1 })).toBe("Water");
  });
});

// ---------------------------------------------------------------------------
// isSectDiurnal
// ---------------------------------------------------------------------------

describe("isSectDiurnal", () => {
  it("returns true for daytime hours (06-17 UTC)", () => {
    const noon = new Date("2026-03-28T12:00:00Z");
    expect(isSectDiurnal(noon)).toBe(true);

    const morning = new Date("2026-03-28T06:00:00Z");
    expect(isSectDiurnal(morning)).toBe(true);
  });

  it("returns false for nighttime hours (18-05 UTC)", () => {
    const evening = new Date("2026-03-28T18:00:00Z");
    expect(isSectDiurnal(evening)).toBe(false);

    const midnight = new Date("2026-03-28T00:00:00Z");
    expect(isSectDiurnal(midnight)).toBe(false);

    const lateNight = new Date("2026-03-28T05:00:00Z");
    expect(isSectDiurnal(lateNight)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// getPlanetarySectElement
// ---------------------------------------------------------------------------

describe("getPlanetarySectElement", () => {
  it("returns correct diurnal elements", () => {
    expect(getPlanetarySectElement("Sun", true)).toBe("Fire");
    expect(getPlanetarySectElement("Moon", true)).toBe("Water");
    expect(getPlanetarySectElement("Mercury", true)).toBe("Air");
    expect(getPlanetarySectElement("Saturn", true)).toBe("Air");
    expect(getPlanetarySectElement("Jupiter", true)).toBe("Air");
  });

  it("returns correct nocturnal elements", () => {
    expect(getPlanetarySectElement("Mercury", false)).toBe("Earth");
    expect(getPlanetarySectElement("Venus", false)).toBe("Earth");
    expect(getPlanetarySectElement("Mars", false)).toBe("Water");
    expect(getPlanetarySectElement("Saturn", false)).toBe("Earth");
    expect(getPlanetarySectElement("Jupiter", false)).toBe("Fire");
  });

  it("returns Air fallback for unknown planet", () => {
    expect(getPlanetarySectElement("Vulcan", true)).toBe("Air");
  });

  it("treats an inherited Object.prototype name as unknown, not as a planet", () => {
    expect(getPlanetarySectElement("constructor", true)).toBe("Air");
  });
});

describe("getSectElements", () => {
  it("returns every planet's pair from the table", () => {
    for (const [planet, pair] of Object.entries(PLANETARY_SECTARIAN_ELEMENTS)) {
      expect(getSectElements(planet)).toEqual(pair);
    }
  });

  it("returns undefined for a body with no sect pair", () => {
    expect(getSectElements("Ascendant")).toBeUndefined();
    expect(getSectElements("toString")).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// getZodiacQuality
// ---------------------------------------------------------------------------

describe("getZodiacQuality", () => {
  it("returns Cardinal for Cardinal signs", () => {
    expect(getZodiacQuality("Aries")).toBe("Cardinal");
    expect(getZodiacQuality("Cancer")).toBe("Cardinal");
    expect(getZodiacQuality("Libra")).toBe("Cardinal");
    expect(getZodiacQuality("Capricorn")).toBe("Cardinal");
  });

  it("returns Fixed for Fixed signs", () => {
    expect(getZodiacQuality("Taurus")).toBe("Fixed");
    expect(getZodiacQuality("Leo")).toBe("Fixed");
    expect(getZodiacQuality("Scorpio")).toBe("Fixed");
    expect(getZodiacQuality("Aquarius")).toBe("Fixed");
  });

  it("returns Mutable for Mutable signs", () => {
    expect(getZodiacQuality("Gemini")).toBe("Mutable");
    expect(getZodiacQuality("Virgo")).toBe("Mutable");
    expect(getZodiacQuality("Sagittarius")).toBe("Mutable");
    expect(getZodiacQuality("Pisces")).toBe("Mutable");
  });

  it("normalizes casing correctly", () => {
    expect(getZodiacQuality("aries")).toBe("Cardinal");
    // "TAURUS" → charAt(0).toUpperCase() + slice(1).toLowerCase() = "Taurus" → Fixed
    expect(getZodiacQuality("TAURUS")).toBe("Fixed");
  });

  it("returns Mutable for completely unknown sign", () => {
    expect(getZodiacQuality("Xyzzy")).toBe("Mutable");
  });
});

// ---------------------------------------------------------------------------
// getCurrentPlanetaryContribution
// ---------------------------------------------------------------------------

describe("getCurrentPlanetaryContribution", () => {
  it("returns ESMS values for known planet", () => {
    const result = getCurrentPlanetaryContribution("Sun", true, "Leo");
    expect(result.esms).toEqual({ Spirit: 1, Essence: 0, Matter: 0, Substance: 0 });
    expect(result.sectElement).toBe("Fire");
    expect(result.signElement).toBe("Fire"); // Leo is Fire
  });

  it("returns null signElement when no sign provided", () => {
    const result = getCurrentPlanetaryContribution("Moon", false);
    expect(result.signElement).toBeNull();
  });

  it("returns zeroed ESMS for unknown planet", () => {
    const result = getCurrentPlanetaryContribution("Vulcan", true);
    expect(result.esms).toEqual({ Spirit: 0, Essence: 0, Matter: 0, Substance: 0 });
  });
});

// ---------------------------------------------------------------------------
// validatePlanetaryPositions
// ---------------------------------------------------------------------------

describe("validatePlanetaryPositions", () => {
  it("returns true for valid positions", () => {
    expect(validatePlanetaryPositions({ Sun: "Aries", Moon: "Cancer" })).toBe(true);
  });

  it("returns false for null/undefined/non-object", () => {
    expect(validatePlanetaryPositions(null)).toBe(false);
    expect(validatePlanetaryPositions(undefined)).toBe(false);
    expect(validatePlanetaryPositions("string")).toBe(false);
  });

  it("returns false when values are not strings", () => {
    expect(validatePlanetaryPositions({ Sun: 42 })).toBe(false);
  });

  it("returns true for empty object", () => {
    expect(validatePlanetaryPositions({})).toBe(true);
  });
});
