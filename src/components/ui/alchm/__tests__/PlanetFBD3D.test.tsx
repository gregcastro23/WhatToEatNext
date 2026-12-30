/**
 * Unit & component tests for the 3D Planetary Free-Body Diagram overhaul.
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { buildFreeBodyDiagrams, type FBDPositionInput, type FBDVector, type PlanetFBD } from "@/calculations/planetaryFBD";
import {
  FBD_CAMERA_PRESETS,
  FBD_RESULTANT_BADGE,
  FBD_VIEWPORT,
  buildProjectedFBDScene,
  projectPoint3D,
  resolveLabelCollisions,
  vectorToWorld3D,
} from "../fbd3dProjection";
import PlanetFBDCard from "../PlanetFBDCard";
import PlanetaryEcosystem3DStage from "../PlanetaryEcosystem3DStage";

const LIVE_SKY: Record<string, FBDPositionInput> = {
  Sun: { sign: "leo", degree: 15.4, exactLongitude: 135.4, longitudeSpeed: 0.98 },
  Moon: { sign: "cancer", degree: 2.3, exactLongitude: 92.3, longitudeSpeed: 13.2 },
  Mercury: { sign: "virgo", degree: 1.7, exactLongitude: 151.7, longitudeSpeed: 1.4 },
  Venus: { sign: "virgo", degree: 20.9, exactLongitude: 170.9, longitudeSpeed: 1.1 },
  Mars: { sign: "cancer", degree: 10.2, exactLongitude: 100.2, longitudeSpeed: 0.52 },
  Jupiter: { sign: "aries", degree: 0.6, exactLongitude: 0.6, longitudeSpeed: 0.13 },
  Saturn: { sign: "pisces", degree: 7.8, exactLongitude: 337.8, longitudeSpeed: 0.03 },
  Uranus: { sign: "taurus", degree: 11.5, exactLongitude: 41.5, longitudeSpeed: 0.04 },
  Neptune: { sign: "pisces", degree: 24.6, exactLongitude: 354.6, longitudeSpeed: -0.01 },
  Pluto: { sign: "aquarius", degree: 0.9, exactLongitude: 300.9, longitudeSpeed: -0.02 },
};

const WINTER_CLUSTER_SKY: Record<string, FBDPositionInput> = {
  Sun: { sign: "capricorn", degree: 7.0, exactLongitude: 277.0, longitudeSpeed: 1.02 },
  Moon: { sign: "virgo", degree: 11.65, exactLongitude: 161.65, longitudeSpeed: 13.89 },
  Mercury: { sign: "sagittarius", degree: 17.5, exactLongitude: 257.5, longitudeSpeed: 1.48 },
  Venus: { sign: "aquarius", degree: 22.3, exactLongitude: 322.3, longitudeSpeed: 1.14 },
  Mars: { sign: "leo", degree: 2.1, exactLongitude: 122.1, longitudeSpeed: -0.25 },
  Jupiter: { sign: "gemini", degree: 14.2, exactLongitude: 74.2, longitudeSpeed: -0.12 },
  Saturn: { sign: "pisces", degree: 14.4, exactLongitude: 344.4, longitudeSpeed: 0.05 },
  Uranus: { sign: "taurus", degree: 23.6, exactLongitude: 53.6, longitudeSpeed: -0.03 },
  Neptune: { sign: "pisces", degree: 27.3, exactLongitude: 357.3, longitudeSpeed: 0.01 },
  Pluto: { sign: "aquarius", degree: 0.8, exactLongitude: 300.8, longitudeSpeed: 0.02 },
};

const STATIC_SKY: Record<string, FBDPositionInput> = {
  Sun: { sign: "aries", degree: 12, exactLongitude: 12 },
  Mars: { sign: "aries", degree: 12, exactLongitude: 12 },
  Jupiter: { sign: "leo", degree: 12, exactLongitude: 132 },
};

function makeVector(overrides: Partial<FBDVector> & Pick<FBDVector, "id" | "kind" | "angleDeg">): FBDVector {
  return {
    source: "Test",
    label: overrides.id.toUpperCase(),
    magnitude: 0.6,
    normalized: 0.7,
    polarity: "harmonious",
    detail: "synthetic test vector",
    ...overrides,
  };
}

function liveCards(): PlanetFBD[] {
  return buildFreeBodyDiagrams({ positions: LIVE_SKY, diurnal: true }).cards;
}

describe("fbd3dProjection", () => {
  test("top-down ecliptic preset preserves cardinal ecliptic directions", () => {
    const cam = FBD_CAMERA_PRESETS.ecliptic.camera;
    const right = projectPoint3D({ x: 1, y: 0, z: 0 }, cam);
    const up = projectPoint3D({ x: 0, y: 1, z: 0 }, cam);
    const left = projectPoint3D({ x: -1, y: 0, z: 0 }, cam);
    const down = projectPoint3D({ x: 0, y: -1, z: 0 }, cam);
    expect(right.x).toBeGreaterThan(FBD_VIEWPORT.cx);
    expect(left.x).toBeLessThan(FBD_VIEWPORT.cx);
    expect(up.y).toBeLessThan(FBD_VIEWPORT.cy);
    expect(down.y).toBeGreaterThan(FBD_VIEWPORT.cy);
  });

  test("separates collinear sign and sect vectors onto opposite Z strata", () => {
    const signVec = makeVector({ id: "sign-fire", kind: "sign", angleDeg: 90 });
    const sectVec = makeVector({ id: "sect-fire", kind: "sect", angleDeg: 90 });
    const signW = vectorToWorld3D(signVec);
    const sectW = vectorToWorld3D(sectVec);
    expect(signW.z).toBeGreaterThan(0);
    expect(sectW.z).toBeLessThan(0);

    for (const preset of ["iso", "strata"] as const) {
      const pSign = projectPoint3D(signW, FBD_CAMERA_PRESETS[preset].camera);
      const pSect = projectPoint3D(sectW, FBD_CAMERA_PRESETS[preset].camera);
      expect(Math.hypot(pSign.x - pSect.x, pSign.y - pSect.y)).toBeGreaterThan(45);
    }
  });

  test("resolves label collisions with zero overlap and strict viewport containment", () => {
    const angles = [356, 358, 0, 2, 4];
    const seeds = angles.map((deg, idx) => {
      const pt = projectPoint3D(
        { x: Math.cos((deg * Math.PI) / 180), y: Math.sin((deg * Math.PI) / 180), z: (idx - 2) * 0.08 },
        FBD_CAMERA_PRESETS.iso.camera,
      );
      return {
        id: `v-${idx}`,
        tipX: pt.x,
        tipY: pt.y,
        label: `△ PLANET-${idx}`,
        hasCountdown: idx % 2 === 0,
      };
    });
    const boxes = resolveLabelCollisions(seeds, [{ x: FBD_VIEWPORT.cx, y: FBD_VIEWPORT.cy, halfW: 24, halfH: 24 }]);
    expect(boxes).toHaveLength(5);

    for (let i = 0; i < boxes.length; i += 1) {
      const a = boxes[i];
      if (!a) continue;
      expect(a.x - a.width / 2).toBeGreaterThanOrEqual(0);
      expect(a.x + a.width / 2).toBeLessThanOrEqual(FBD_VIEWPORT.width);
      expect(a.y - a.height / 2).toBeGreaterThanOrEqual(0);
      expect(a.y + a.height / 2).toBeLessThanOrEqual(FBD_VIEWPORT.height);
      for (let j = i + 1; j < boxes.length; j += 1) {
        const b = boxes[j];
        if (!b) continue;
        const overlapX = (a.width + b.width) / 2 - Math.abs(b.x - a.x);
        const overlapY = (a.height + b.height) / 2 - Math.abs(b.y - a.y);
        expect(overlapX > 0 && overlapY > 0).toBe(false);
      }
    }
  });

  test("produces zero pill-to-pill and pill-to-resultant overlaps across live and winter skies in all presets", () => {
    const skies = [LIVE_SKY, WINTER_CLUSTER_SKY];
    const presets = ["iso", "ecliptic", "strata"] as const;
    for (const sky of skies) {
      const cards = buildFreeBodyDiagrams({ positions: sky, diurnal: true }).cards;
      for (const preset of presets) {
        for (const card of cards) {
          const scene = buildProjectedFBDScene(card, FBD_CAMERA_PRESETS[preset].camera, "all");
          const all = [...scene.backVectors, ...scene.frontVectors].map((v) => v.labelBox);
          for (let i = 0; i < all.length; i += 1) {
            const a = all[i];
            if (!a) continue;
            expect(a.x - a.width / 2).toBeGreaterThanOrEqual(0);
            expect(a.x + a.width / 2).toBeLessThanOrEqual(FBD_VIEWPORT.width);
            expect(a.y - a.height / 2).toBeGreaterThanOrEqual(0);
            expect(a.y + a.height / 2).toBeLessThanOrEqual(FBD_VIEWPORT.height);
            const resOverlapX = a.width / 2 + FBD_RESULTANT_BADGE.halfW - Math.abs(a.x - scene.resultantLabelPos.x);
            const resOverlapY = a.height / 2 + FBD_RESULTANT_BADGE.halfH - Math.abs(a.y - scene.resultantLabelPos.y);
            expect(resOverlapX > 0 && resOverlapY > 0).toBe(false);
            for (let j = i + 1; j < all.length; j += 1) {
              const b = all[j];
              if (!b) continue;
              const overlapX = (a.width + b.width) / 2 - Math.abs(b.x - a.x);
              const overlapY = (a.height + b.height) / 2 - Math.abs(b.y - a.y);
              expect(overlapX > 0 && overlapY > 0).toBe(false);
            }
          }
        }
      }
    }
  });
});

describe("PlanetFBDCard 3D controls and degradation", () => {
  test("switches presets, filters layers, and orbits via keyboard arrows", () => {
    const [sun] = liveCards();
    if (!sun) throw new Error("expected Sun card");
    render(<PlanetFBDCard fbd={sun} />);

    expect(screen.getByRole("button", { name: "3D Iso" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Top" }));
    expect(screen.getByRole("button", { name: "Top" })).toHaveAttribute("aria-pressed", "true");

    const stage = screen.getByRole("application", { name: /Interactive 3D free-body diagram for Sun/i });
    fireEvent.keyDown(stage, { key: "ArrowRight" });
    expect(screen.getByRole("button", { name: "Reset" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Majors" }));
    expect(screen.queryByRole("button", { name: /UPPER \+Z · SIGN/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Alchemy" }));
    expect(screen.getByRole("button", { name: /UPPER \+Z · SIGN/i })).toBeInTheDocument();
  });

  test("degrades honestly when kinematics are unavailable", () => {
    const staticCards = buildFreeBodyDiagrams({ positions: STATIC_SKY, diurnal: true }).cards;
    const sun = staticCards.find((c) => c.planet === "Sun");
    if (!sun) throw new Error("expected static Sun card");
    render(<PlanetFBDCard fbd={sun} />);

    expect(screen.getByText(/STATIC CHART · MOTION N\/A/i)).toBeInTheDocument();
    expect(screen.getByText("p —")).toBeInTheDocument();
    expect(screen.getByText("ω —")).toBeInTheDocument();
    expect(screen.queryByText(/applying ·/i)).not.toBeInTheDocument();
  });
});

describe("PlanetaryEcosystem3DStage", () => {
  test("falls back cleanly to interactive Vector 3D SVG in jsdom and notifies selection", () => {
    const onSelectPlanet = jest.fn();
    const onJumpToCard = jest.fn();
    const cards = liveCards();
    render(
      <PlanetaryEcosystem3DStage
        fbds={cards}
        selectedPlanet={null}
        onSelectPlanet={onSelectPlanet}
        onJumpToCard={onJumpToCard}
      />,
    );

    expect(screen.getByRole("img", { name: /3D Vector Planetary Force Observatory/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Focus Sun/i }));
    expect(onSelectPlanet).toHaveBeenCalledWith("Sun");
  });
});
