"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HOME_SECTION_IDS } from "@/components/home/homeSections";
import { KitchenTipStrip } from "@/components/home/KitchenTipStrip";
import { LiveHero } from "@/components/home/LiveHero";
import { RecipeMintPromo } from "@/components/home/RecipeMintPromo";
import type { JSX } from "react";

const NATAL_DISMISSED_KEY = "alchm:natal:dismissed";

function NatalPromptBanner(): JSX.Element | null {
  const params = useSearchParams();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (params?.get("prompt") !== "natal") return;
    try {
      if (window.localStorage.getItem(NATAL_DISMISSED_KEY) === "1") return;
    } catch {
      /* localStorage unavailable */
    }
    setVisible(true);
  }, [params]);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(NATAL_DISMISSED_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className="border border-alchm-copper/30 bg-alchm-copper/5 text-alchm-copper/80 rounded px-4 py-2"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <Link
        href="/onboarding"
        style={{
          flex: 1,
          fontSize: 13,
          textDecoration: "none",
          color: "inherit",
        }}
      >
        Complete your natal chart to unlock personalized cosmic recommendations
        →
      </Link>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss"
        style={{
          background: "transparent",
          border: "none",
          cursor: "pointer",
          color: "inherit",
          fontSize: 16,
          lineHeight: 1,
          padding: "0 4px",
          opacity: 0.6,
          flexShrink: 0,
        }}
      >
        ×
      </button>
    </div>
  );
}

const DynamicLivePriceTicker = dynamic(
  () => import("@/components/economy/LivePriceTicker"),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        style={{
          minHeight: 46,
          borderRadius: 12,
          border: "1px solid rgba(139,92,246,0.15)",
          background: "rgba(18,16,26,0.45)",
        }}
      />
    ),
  },
);

const DynamicCurrentPlanetaryPlacements = dynamic(
  () => import("@/components/PlanetaryContributionsChart"),
  { ssr: false, loading: () => <SectionLoader label="Reading current planetary placements…" /> },
);

const DynamicVesselExperimentSession = dynamic(
  () => import("@/components/home/experiment/VesselExperimentSession"),
  { ssr: false, loading: () => <SectionLoader label="Preparing the Hermetic Vessel experiment bench…" /> },
);

const DynamicHistoricalEchoes = dynamic(
  () => import("@/components/HistoricalEchoes"),
  { ssr: false, loading: () => <SectionLoader label="Computing historical return…" /> },
);

function LazyHistoricalReturnSection(): JSX.Element {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (activated) return;
    const targetHash = `#${HOME_SECTION_IDS.historicalReturn}`;
    if (typeof window !== "undefined" && window.location.hash === targetHash) {
      setActivated(true);
      return;
    }
    const onHash = (): void => {
      if (window.location.hash === targetHash) setActivated(true);
    };
    window.addEventListener("hashchange", onHash);
    const el = hostRef.current;
    const observer =
      el && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              if (entries.some((e) => e.isIntersecting)) {
                setActivated(true);
                observer?.disconnect();
              }
            },
            { rootMargin: "320px" },
          )
        : null;
    if (el && observer) observer.observe(el);
    return (): void => {
      window.removeEventListener("hashchange", onHash);
      observer?.disconnect();
    };
  }, [activated]);

  return (
    <div ref={hostRef}>
      {activated ? (
        <DynamicHistoricalEchoes />
      ) : (
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl p-5"
          style={{ background: "rgba(255,255,255,0.02)", border: "1px solid var(--line)" }}
        >
          <div>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--fg)" }}>Compare today&apos;s chart placements above against the exact Solar Return or outer-planet epoch return.</p>
            <p className="t-mono" style={{ margin: "4px 0 0", fontSize: 10.5, color: "var(--fg-mute)" }}>Scroll here or activate to calculate historical returns on demand.</p>
          </div>
          <button type="button" onClick={() => setActivated(true)} className="alchm-btn" style={{ whiteSpace: "nowrap", flexShrink: 0 }}>Load Historical Return</button>
        </div>
      )}
    </div>
  );
}

const DynamicBestMatchExplorer = dynamic(
  () =>
    import("@/components/RestaurantDiscovery/BestMatchExplorer").then(
      (mod) => mod.BestMatchExplorer,
    ),
  { loading: () => <SectionLoader label="Loading nearby restaurants…" /> },
);

const DynamicCuisineRecommender = dynamic(
  () => import("@/components/home/DynamicCuisineRecommender"),
  { loading: () => <SectionLoader label="Loading cuisine recommender…" /> },
);

const EnhancedSauceRecommender = dynamic(
  () => import("@/components/recommendations/EnhancedSauceRecommender"),
  { loading: () => <SectionLoader label="Loading sauce recommender…" /> },
);

const EnhancedIngredientRecommender = dynamic(
  () => import("@/components/recommendations/EnhancedIngredientRecommender"),
  { loading: () => <SectionLoader label="Loading ingredient recommender…" /> },
);

const EnhancedCookingMethodRecommender = dynamic(
  () => import("@/components/recommendations/EnhancedCookingMethodRecommender"),
  { loading: () => <SectionLoader label="Loading cooking methods…" /> },
);

/* Each section's search, loaded with its section. */
const CuisineRecipeSearch = dynamic(
  () => import("@/components/home/search/CuisineRecipeSearch").then((mod) => mod.CuisineRecipeSearch),
  { loading: () => <SectionLoader label="Loading recipe search…" /> },
);

const IngredientRecipeBar = dynamic(
  () => import("@/components/home/search/IngredientRecipeBar").then((mod) => mod.IngredientRecipeBar),
  { loading: () => <SectionLoader label="Loading recipe builder…" /> },
);

const MethodGuideSearch = dynamic(
  () => import("@/components/home/search/MethodGuideSearch").then((mod) => mod.MethodGuideSearch),
  { loading: () => <SectionLoader label="Loading cooking guides…" /> },
);

function SectionLoader({ label }: { label: string }): JSX.Element {
  return (
    <div
      className="t-mono"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 20px",
        color: "var(--fg-mute)",
        fontSize: 11,
        letterSpacing: "0.16em",
        textTransform: "uppercase",
      }}
    >
      {label}
    </div>
  );
}

/* ─── Section wrapper ─────────────────────────────────────────────────────── */

function HomeSection({
  id,
  tag,
  title,
  children,
  cta,
}: {
  id?: string;
  tag: string;
  title: string;
  children: React.ReactNode;
  cta?: { label: string; href: string };
}): JSX.Element {
  return (
    <section
      id={id}
      className="alchm-panel"
      style={{
        padding: "20px 22px",
        position: "relative",
        overflow: "hidden",
        // Clears the sticky site header (63–72px) when a jump chip lands here.
        scrollMarginTop: 88,
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <div>
          <div
            className="t-tag"
            style={{ color: "var(--accent-2)", marginBottom: 4 }}
          >
            {tag}
          </div>
          <h2
            className="t-display"
            style={{ fontSize: 22, margin: 0, color: "var(--fg)" }}
          >
            {title}
          </h2>
        </div>
        {cta && (
          <Link
            href={cta.href}
            className="t-mono"
            style={{
              fontSize: 10,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--accent)",
              textDecoration: "none",
              border:
                "1px solid color-mix(in oklch, var(--accent), transparent 60%)",
              borderRadius: 6,
              padding: "6px 12px",
            }}
          >
            {cta.label} →
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

/* ─── Page ────────────────────────────────────────────────────────────────── */

export default function AlchmKitchenHome(): JSX.Element {
  const [selectedCuisine, setSelectedCuisine] = useState<string | null>(null);

  return (
    <>
      {/* The root layout already provides the main landmark. */}
      <div
        className="alchm-home-shell"
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          padding: "20px 16px 48px",
          display: "flex",
          flexDirection: "column",
          gap: 22,
          position: "relative",
        }}
      >
        <style>{`
          @media (max-width: 640px) {
            .alchm-home-shell { padding-inline: 12px !important; }
          }
          .alchm-home-cookmethods :is(h1, h2, h3, h4) { color: var(--fg); }
        `}</style>

        {/* Today's kitchen tips: the first line a visitor reads. */}
        <KitchenTipStrip />

        {/* The consolidated hero: meal-crafting quiz, then masthead +
            "Who's eating tonight?" + capability preview grid, one surface. */}
        <LiveHero />

        {/* Elemental Exchange ribbon — live per-token index (ADR-011).
            A sibling strip, deliberately outside the locked Living Hero. */}
        <DynamicLivePriceTicker variant="ribbon" />

        {/* Natal chart soft-prompt banner (shown after skip) */}
        <NatalPromptBanner />

        {/* 1 · CURRENT PLANETARY PLACEMENTS (live wheel + explicit roster) */}
        <HomeSection
          id={HOME_SECTION_IDS.placements}
          tag="EPHEMERIS · LIVE SKY PLACEMENTS"
          title="Current Planetary Placements"
          cta={{ label: "Celestial Mechanics", href: "/celestial-lab/mechanics" }}
        >
          <DynamicCurrentPlanetaryPlacements />
        </HomeSection>

        {/* 2 · VAS HERMETICUM COOKING EXPERIMENT (stamped to the chart of ignition) */}
        <HomeSection
          id={HOME_SECTION_IDS.experiment}
          tag="VAS HERMETICUM · ELECTIONAL COOKING EXPERIMENT"
          title="Begin a Vessel Experiment · Sealed to Tonight's Chart"
          cta={{ label: "Full Cauldron Lab", href: "/kitchen-lab/alchm" }}
        >
          <DynamicVesselExperimentSession />
        </HomeSection>

        {/* 3 · HISTORICAL RETURN (always strictly after current placements) */}
        <HomeSection
          id={HOME_SECTION_IDS.historicalReturn}
          tag="HISTORICAL RETURN · ANNUAL & EPOCH MIRROR"
          title="Historical Solar & Planetary Returns"
          cta={{ label: "Alchm Quantities", href: "/celestial-lab/alchm" }}
        >
          <LazyHistoricalReturnSection />
        </HomeSection>

        {/* 3 · CUISINE RECOMMENDER */}
        <HomeSection
          id={HOME_SECTION_IDS.cuisines}
          tag="CUISINE · LIVE RECOMMENDATION"
          title="Tonight's cuisine, tuned to the sky"
          cta={{ label: "All cuisines", href: "/cuisines" }}
        >
          <CuisineRecipeSearch />
          <DynamicCuisineRecommender
            selectedCuisine={selectedCuisine}
            onSelectCuisine={(c) => setSelectedCuisine(c === selectedCuisine ? null : c)}
          />
        </HomeSection>


        {/* 2 · INGREDIENT RECOMMENDER */}
        <HomeSection
          id={HOME_SECTION_IDS.ingredients}
          tag="INGREDIENTS · LIVE SKY"
          title="Ingredients aligned with the live sky"
          cta={{ label: "Open my pantry", href: "/pantry" }}
        >
          <IngredientRecipeBar />
          <p
            style={{
              fontSize: 12,
              color: "var(--fg-dim)",
              margin: "0 0 12px",
              lineHeight: 1.5,
            }}
          >
            Tap{" "}
            <span
              className="alchm-chip"
              style={{ fontSize: 10, padding: "2px 8px" }}
            >
              Pantry
            </span>{" "}
            on any card to track it in your kitchen.
          </p>
          <EnhancedIngredientRecommender compact maxItems={6} />
        </HomeSection>

        {/* 3 · COOKING METHOD RECOMMENDER */}
        <HomeSection
          id={HOME_SECTION_IDS.methods}
          tag="METHODS · LIVE THERMODYNAMICS"
          title="Cooking methods aligned with elemental transits"
          cta={{ label: "All methods", href: "/cooking-methods" }}
        >
          <MethodGuideSearch />
          <div className="alchm-home-cookmethods">
            <EnhancedCookingMethodRecommender />
          </div>
        </HomeSection>

        {/* 4 · CELESTIAL PREP (SAUCES)

            `[FIXED 2026-08-16]` This section carried a Sauces/Methods tab whose
            Methods branch mounted a SECOND full EnhancedCookingMethodRecommender
            — the same 26-method surface already rendered in section 3 above.
            Both section comments were even numbered "3", which is the copy-paste
            this came from. Two live instances each ran their own 60-second
            /api/alchm-quantities poll and their own refreshPlanetaryPositions()
            on mount, so the homepage made twice the requests and twice the
            per-method computation to render the identical thing twice.
            Methods now live in section 3 only; this section is sauces. */}
        <HomeSection
          id={HOME_SECTION_IDS.sauces}
          tag="PREPARATION · CELESTIAL PREP"
          title="Celestial Prep: Sauces"
        >
          <EnhancedSauceRecommender />
        </HomeSection>

        {/* 5 · RECIPE MINTING PROMOTION · IMMUTABLE LEDGER */}
        <HomeSection
          tag="LEDGER · RECIPE MINTING"
          title="Prove It’s Yours Forever · Mint Your Recipe"
        >
          <RecipeMintPromo />
        </HomeSection>

        {/* Footer hint to the Lab */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            padding: "20px 0",
          }}
        >
          <Link
            href="/kitchen-lab"
            className="t-mono"
            style={{
              fontSize: 10,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "var(--fg-mute)",
              textDecoration: "none",
              padding: "8px 16px",
              border:
                "1px dashed color-mix(in oklch, var(--accent), transparent 60%)",
              borderRadius: 999,
            }}
          >
            Open the Laboratory →
          </Link>
        </div>

        {/* Restaurant Discovery Slide-out Drawer */}
        <div
          style={{
            position: "fixed",
            top: 0,
            right: 0,
            height: "100%",
            width: "100%",
            maxWidth: 460,
            backgroundColor: "#0E0C16",
            borderLeft: "1px solid rgba(255,255,255,0.08)",
            zIndex: 100,
            boxShadow: "-10px 0 30px rgba(0,0,0,0.5)",
            transform: selectedCuisine ? "translateX(0)" : "translateX(100%)",
            transition: "transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Drawer Header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "20px 24px",
              borderBottom: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <div>
              <div
                className="t-tag"
                style={{ color: "var(--accent-2)", fontSize: 9, letterSpacing: "0.15em", marginBottom: 2 }}
              >
                CUISINE DISCOVERY
              </div>
              <h2
                className="t-display"
                style={{ fontSize: 20, margin: 0, color: "var(--fg)" }}
              >
                {selectedCuisine ? `${selectedCuisine} Matches` : "Discovery"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCuisine(null)}
              aria-label="Close drawer"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "50%",
                width: 32,
                height: 32,
                cursor: "pointer",
                color: "var(--fg-dim)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 14,
                transition: "all 0.2s",
              }}
            >
              ✕
            </button>
          </div>

          {/* Drawer Content */}
          <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
            {selectedCuisine && (
              <DynamicBestMatchExplorer
                initialCuisine={selectedCuisine}
                showHeader={false}
              />
            )}
          </div>
        </div>

        {/* Drawer Backdrop Overlay */}
        {selectedCuisine && (
          <button
            type="button"
            aria-label="Close cuisine details"
            onClick={() => setSelectedCuisine(null)}
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(0,0,0,0.6)",
              backdropFilter: "blur(4px)",
              zIndex: 99,
              transition: "opacity 0.3s ease-out",
            }}
          />
        )}
      </div>
    </>
  );
}
