"use client";

import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Suspense, useState, useEffect, useCallback, useRef } from "react";
import {
  FaSyncAlt,
  FaSun,
  FaMoon,
  FaCoins,
} from "react-icons/fa";
import AlchmKinetics from "@/components/alchm-kinetics";
import { TokenRainParticles } from "@/components/economy/TokenRainParticles";
import PlanetaryAspectsDisplay from "@/components/PlanetaryAspectsDisplay";
import PlanetaryContributionsChart from "@/components/PlanetaryContributionsChart";
import { QuantityContextStrip } from "@/components/QuantityContext";
import { AlchemicalStatisticsProvider } from "@/contexts/AlchemicalStatisticsContext";
import { emitTokenEconomyUpdate } from "@/hooks/useTokenEconomy";
import { readJson, safeReadJson } from "@/lib/api/json";
import { _logger } from "@/lib/logger";
import {
  CelestialLabBalanceResponseSchema,
  CelestialLabQuantitiesResponseSchema,
  type CelestialLabQuantitiesResponse,
} from "@/lib/validation/accountResponseSchemas";
import type { TokenBalances, UserStreak } from "@/types/economy";
import { parseClaimDailyResponse, type ClaimedYield } from "./claimDailyParser";

const AlchmQuantitiesTrends = dynamic(
  () => import("@/components/alchm-quantities-trends"),
  { ssr: false }
);

const AlchmQuantitiesStatistics = dynamic(
  () => import("@/components/alchm-quantities-statistics"),
  { ssr: false }
);

const HistoricalEchoes = dynamic(
  () => import("@/components/HistoricalEchoes"),
  { ssr: false }
);

const TokenBalanceTrends = dynamic(
  () => import("@/components/economy/TokenBalanceTrends").then(mod => mod.TokenBalanceTrends),
  { ssr: false }
);

const ZodiacWheelInteractive = dynamic(
  () => import("@/components/time-laboratory/zodiac-wheel-interactive").then(mod => mod.ZodiacWheelInteractive),
  { ssr: false }
);

const PlanetaryAgentsView = dynamic(
  () => import("@/components/time-laboratory/planetary-agents-view").then(mod => mod.PlanetaryAgentsView),
  { ssr: false }
);

// ─── Token Config ─────────────────────────────────────────────────────────────

/**
 * Copy constraint: quantities (Spirit/Essence/Matter/Substance) come from the
 * planets in the sky; elements (Fire/Water/Earth/Air) come from the signs those
 * planets occupy. They are orthogonal readings and must never be presented as
 * the same four things — see the header of `src/utils/planetaryAlchemyMapping.ts`.
 * Each `sources` list is the set of planets contributing that quantity in
 * `PLANETARY_ALCHEMY`; keep them in sync with that table.
 */
const TOKEN_CONFIG = [
  {
    key: "Spirit" as const,
    balanceKey: "spirit" as const,
    symbol: "🝇",
    label: "Spirit",
    subtitle: "Creative Force",
    description:
      "Governs intuitive cooking, creative impulse, and alchemical spark. Fuels innovative recipe generation.",
    color: "amber",
    bgGradient: "from-amber-500/20 via-yellow-500/10 to-transparent",
    borderColor: "border-amber-500/30",
    glowColor: "shadow-amber-500/20",
    glowHex: "rgba(251,191,36,0.35)",
    textColor: "text-amber-400",
    barColor: "from-amber-500 to-yellow-400",
    ringColor: "ring-amber-500/30",
    chartStroke: "#f59e0b",
    sources: "Sun · Mercury · Jupiter · Saturn",
  },
  {
    key: "Essence" as const,
    balanceKey: "essence" as const,
    symbol: "🝑",
    label: "Essence",
    subtitle: "Life Energy",
    description:
      "The flow of feeling, flavor connection, and emotional resonance. Amplifies personalization and intuition.",
    color: "blue",
    bgGradient: "from-blue-500/20 via-cyan-500/10 to-transparent",
    borderColor: "border-blue-500/30",
    glowColor: "shadow-blue-500/20",
    glowHex: "rgba(96,165,250,0.35)",
    textColor: "text-blue-400",
    barColor: "from-blue-500 to-cyan-400",
    ringColor: "ring-blue-500/30",
    chartStroke: "#3b82f6",
    sources: "Moon · Venus · Mars · Jupiter · Uranus · Neptune · Pluto",
  },
  {
    key: "Matter" as const,
    balanceKey: "matter" as const,
    symbol: "🝙",
    label: "Matter",
    subtitle: "Physical Form",
    description:
      "Physical nourishment, grounding, and weight. Governs nutritional depth and satiation.",
    color: "emerald",
    bgGradient: "from-emerald-500/20 via-green-500/10 to-transparent",
    borderColor: "border-emerald-500/30",
    glowColor: "shadow-emerald-500/20",
    glowHex: "rgba(52,211,153,0.35)",
    textColor: "text-emerald-400",
    barColor: "from-emerald-500 to-green-400",
    ringColor: "ring-emerald-500/30",
    chartStroke: "#10b981",
    sources: "Moon · Venus · Mars · Saturn · Uranus · Pluto",
  },
  {
    key: "Substance" as const,
    balanceKey: "substance" as const,
    symbol: "🝉",
    label: "Substance",
    subtitle: "Etheric Field",
    description:
      "Building blocks, metabolic fuel, and adaptive energy. Governs the etheric substrate of all transmutations.",
    color: "purple",
    bgGradient: "from-purple-500/20 via-fuchsia-500/10 to-transparent",
    borderColor: "border-purple-500/30",
    glowColor: "shadow-purple-500/20",
    glowHex: "rgba(192,132,252,0.35)",
    textColor: "text-purple-400",
    barColor: "from-purple-500 to-fuchsia-400",
    ringColor: "ring-purple-500/30",
    chartStroke: "#8b5cf6",
    sources: "Mercury · Neptune",
  },
] as const;

// ─── Tab Definition ───────────────────────────────────────────────────────────

type Tab = "economy" | "kinetics" | "aspects" | "trends" | "statistics" | "zodiac" | "agents";

const VALID_TABS: Set<Tab> = new Set([
  "economy",
  "kinetics",
  "aspects",
  "trends",
  "statistics",
  "zodiac",
  "agents",
]);

const TABS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: "economy", label: "Token Economy", icon: "⚗️" },
  { id: "kinetics", label: "Physics", icon: "⚡" },
  { id: "aspects", label: "Aspects", icon: "☌" },
  { id: "zodiac", label: "Zodiac Wheel", icon: "🌌" },
  { id: "agents", label: "Agents", icon: "👥" },
  { id: "trends", label: "Trends", icon: "📈" },
  { id: "statistics", label: "Statistics", icon: "📊" },
];

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner(): React.JSX.Element {
  return (
    <div className="flex justify-center items-center h-48">
      <div className="relative">
        <div className="w-12 h-12 rounded-full border-2 border-white/10 animate-spin border-t-amber-400" />
        <div className="absolute inset-0 w-12 h-12 rounded-full border-2 border-transparent animate-spin border-b-purple-400 [animation-delay:0.15s]" />
      </div>
    </div>
  );
}

// ─── Token Card (per-token hero card with live balance + value) ───────────────

type AlchemyData = CelestialLabQuantitiesResponse;

// Human-readable labels for the machine-readable degraded reasons (see DegradedInfo).
const DEGRADED_REASON_LABELS: Record<string, string> = {
  "astronomy-engine-fallback": "Live ephemeris unavailable — using static positions",
  "stale-positions": "Positions interpolated from a fixed reference date",
  "monica-degenerate": "Monica could not be computed (degenerate default)",
};

function degradedReasonLabel(reason: string): string {
  return DEGRADED_REASON_LABELS[reason] ?? reason;
}

function TokenHeroCard({
  cfg,
  balance,
  liveValue,
  isDebitFlashing,
  alchData,
}: {
  cfg: (typeof TOKEN_CONFIG)[number];
  balance: number;
  liveValue: number;
  isDebitFlashing: boolean;
  alchData: AlchemyData | null;
}): React.JSX.Element {
  const total = alchData
    ? alchData.quantities.Spirit +
    alchData.quantities.Essence +
    alchData.quantities.Matter +
    alchData.quantities.Substance
    : 0;
  const share = total > 0 ? (liveValue / total) * 100 : 0;
  const maxVal = 10;
  const barWidth = Math.min((liveValue / maxVal) * 100, 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`relative rounded-3xl overflow-hidden border ${cfg.borderColor} bg-gradient-to-br ${cfg.bgGradient} backdrop-blur-xl shadow-2xl ${cfg.glowColor}`}
      style={{ boxShadow: `0 8px 40px ${cfg.glowHex}, 0 2px 8px rgba(0,0,0,0.4)` }}
    >
      {/* Glow orb */}
      <div
        className="absolute -top-6 -right-6 w-28 h-28 rounded-full blur-2xl opacity-40 pointer-events-none"
        style={{ background: cfg.glowHex }}
      />

      <div className="relative z-10 p-6">
        {/* Header row */}
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center bg-gradient-to-br ${cfg.barColor} shadow-lg`}
            >
              <span className="text-xl text-white font-serif leading-none">
                {cfg.symbol}
              </span>
            </div>
            <div>
              <h3 className="text-base font-black text-white tracking-wider uppercase">
                {cfg.label}
              </h3>
              <p className="text-[10px] text-white/40 font-medium uppercase tracking-[0.25em]">
                {cfg.subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Live Value (planetary quantity) */}
        <div className="mb-4">
          <div className="text-[10px] text-white/30 uppercase tracking-[0.3em] mb-1 font-bold">
            Live Planetary Value
          </div>
          <div className={`text-4xl font-black tabular-nums ${cfg.textColor}`}>
            {liveValue.toFixed(3)}
          </div>
          <div className="text-[10px] text-white/20 font-mono mt-0.5">
            {share.toFixed(1)}% of total A#
          </div>
          <div className="text-[10px] text-white/20 font-mono mt-0.5 leading-relaxed">
            from {cfg.sources}
          </div>
          <QuantityContextStrip
            path={`esms.${cfg.key}`}
            value={liveValue}
            stroke={cfg.chartStroke}
            className="mt-2"
          />
        </div>

        {/* Progress bar for live value */}
        <div className="mb-5">
          <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full bg-gradient-to-r ${cfg.barColor}`}
              initial={{ width: 0 }}
              animate={{ width: `${barWidth}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-white/[0.06] mb-4" />

        {/* Wallet Balance */}
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] text-white/30 uppercase tracking-[0.3em] mb-1 font-bold">
              Wallet Balance
            </div>
            <motion.div
              animate={
                isDebitFlashing
                  ? { color: ["#ffffff", "#ef4444", "#ffffff"], scale: [1, 1.15, 1] }
                  : {}
              }
              className={`text-2xl font-black tabular-nums ${cfg.textColor}`}
            >
              {balance.toFixed(1)}
            </motion.div>
          </div>
          <div
            className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${cfg.borderColor} ${cfg.textColor} bg-white/[0.04]`}
          >
            {cfg.label.toUpperCase()}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Momentum Indicator Component ─────────────────────────────────────────────

function MomentumTideDisplay({ momentum }: { momentum: Record<string, number> | undefined }): React.JSX.Element | null {
  if (!momentum) return null;

  const sortedPlanets = Object.entries(momentum).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center gap-4">
        <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em]">
          Celestial Momentum (Tides)
        </div>
        <div className="flex-1 h-px bg-white/5" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {sortedPlanets.map(([planet, value]) => {
          const absVal = Math.abs(value);
          const isAccelerating = value > 0;
          const width = Math.min((absVal / 0.1) * 100, 100); // Scaling factor: 0.1 deg/hr is significant

          return (
            <div key={planet} className="p-3 rounded-2xl bg-white/[0.03] border border-white/5 backdrop-blur-md shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black text-white/50 uppercase tracking-widest">{planet}</span>
                <span className={`text-[10px] font-bold ${isAccelerating ? 'text-amber-400' : 'text-blue-400'}`}>
                  {isAccelerating ? '↑' : '↓'}
                </span>
              </div>
              <div className="text-sm font-black text-white tabular-nums mb-2">
                {value.toFixed(4)}°/hr
              </div>
              <div className="h-1 bg-white/[0.05] rounded-full overflow-hidden">
                <motion.div
                  className={`h-full ${isAccelerating ? 'bg-amber-500' : 'bg-blue-500'}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${width}%` }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Economy Tab ──────────────────────────────────────────────────────────────

interface EconomyTabProps {
  autoClaim?: boolean;
  onAutoClaimHandled?: () => void;
  onSplash?: () => void;
}

function EconomyTab({ autoClaim = false, onAutoClaimHandled, onSplash }: EconomyTabProps): React.JSX.Element {
  const { status: authStatus } = useSession();
  const isAuthenticated = authStatus === "authenticated";

  const [balances, setBalances] = useState<TokenBalances | null>(null);
  const prevBalances = useRef<TokenBalances | null>(null);
  const [streak, setStreak] = useState<UserStreak | null>(null);
  const [canClaim, setCanClaim] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimResult, setClaimResult] = useState<ClaimedYield | null>(null);
  const [debitFlash, setDebitFlash] = useState<string | null>(null);
  const [economyError, setEconomyError] = useState<string | null>(null);
  const autoClaimFiredRef = useRef(false);

  const [alchData, setAlchData] = useState<AlchemyData | null>(null);
  const [alchLoading, setAlchLoading] = useState(true);

  // Fetch token balances
  const fetchBalances = useCallback(async (): Promise<void> => {
    try {
      const res = await fetch("/api/economy/balance", { credentials: "include" });
      if (!res.ok) {
        _logger.warn("[CelestialLab] /api/economy/balance returned non-2xx status", { status: res.status });
        setEconomyError("Token balances temporarily unavailable");
        return;
      }
      const data = await safeReadJson(res, null, {
        parse: (d) => CelestialLabBalanceResponseSchema.parse(d),
      });
      if (data?.success) {
        setBalances(data.balances);
        setStreak(data.streak);
        setCanClaim(data.canClaimDaily);
        setEconomyError(null);
      } else {
        _logger.warn("[CelestialLab] Balance validation failed on 2xx response");
        setEconomyError("Token balances temporarily unavailable");
      }
    } catch (err) {
      _logger.warn("[CelestialLab] Failed to fetch balances", err);
      setEconomyError("Token balances temporarily unavailable");
    }
  }, []);

  // Fetch live ESMS quantities
  const fetchAlchData = useCallback(async (): Promise<void> => {
    try {
      setAlchLoading(true);
      const res = await fetch("/api/alchm-quantities");
      if (!res.ok) {
        _logger.warn("[CelestialLab] /api/alchm-quantities returned non-2xx status", { status: res.status });
        return;
      }
      const data = await safeReadJson(res, null, {
        parse: (d) => CelestialLabQuantitiesResponseSchema.parse(d),
      });
      if (data) {
        setAlchData(data);
      } else {
        _logger.warn("[CelestialLab] Quantities validation failed on 2xx response");
      }
    } catch (err) {
      _logger.warn("[CelestialLab] Failed to fetch alchemy quantities", err);
    } finally {
      setAlchLoading(false);
    }
  }, []);

  // Debit flash detection
  useEffect(() => {
    if (balances && prevBalances.current) {
      const keys: Array<keyof Pick<TokenBalances, "spirit" | "essence" | "matter" | "substance">> =
        ["spirit", "essence", "matter", "substance"];
      for (const k of keys) {
        if (balances[k] < prevBalances.current[k]) {
          setDebitFlash(k);
          if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
            navigator.vibrate(15);
          }
          setTimeout(() => setDebitFlash(null), 1000);
          break;
        }
      }
    }
    if (balances) prevBalances.current = balances;
  }, [balances]);

  useEffect(() => {
    if (isAuthenticated) fetchBalances().catch(() => {});
    fetchAlchData().catch(() => {});
    const interval = setInterval(() => {
      if (isAuthenticated) fetchBalances().catch(() => {});
      fetchAlchData().catch(() => {});
    }, 30000);
    return (): void => clearInterval(interval);
  }, [isAuthenticated, fetchBalances, fetchAlchData]);

  // Claim daily
  const handleClaim = useCallback(async (): Promise<void> => {
    setClaiming(true);
    setEconomyError(null);
    try {
      const res = await fetch("/api/economy/claim-daily", {
        method: "POST",
        credentials: "include",
      });
      const data = await readJson(res, parseClaimDailyResponse);
      if (data.success && data.yield) {
        setClaimResult(data.yield);
        if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
          navigator.vibrate([10, 30, 10]);
        }
        setCanClaim(false);
        await fetchBalances();
        // Fire the token rain splash and broadcast to the rest of the app.
        onSplash?.();
        emitTokenEconomyUpdate({
          source: "claim",
          credits: data.yield.distribution,
        });
        setTimeout(() => setClaimResult(null), 5000);
      } else {
        setEconomyError(data.message ?? "Failed to claim daily yield");
      }
    } catch {
      setEconomyError("Failed to claim daily yield");
    } finally {
      setClaiming(false);
    }
  }, [fetchBalances, onSplash]);

  // Auto-claim when the page is entered with ?claim=true (from DailyAlignmentWidget).
  useEffect(() => {
    if (!autoClaim || autoClaimFiredRef.current) return;
    // Wait for the first balance load so we know whether canClaim is true.
    if (balances === null) return;
    autoClaimFiredRef.current = true;
    if (canClaim && !claiming) {
      handleClaim().catch(() => {});
    }
    // Regardless of whether we claimed, strip the flag so a nav-back doesn't retrigger.
    onAutoClaimHandled?.();
  }, [autoClaim, balances, canClaim, claiming, handleClaim, onAutoClaimHandled]);

  const totalANumber = alchData
    ? alchData.quantities.Spirit +
    alchData.quantities.Essence +
    alchData.quantities.Matter +
    alchData.quantities.Substance
    : 0;

  return (
    <div className="space-y-10">
      {/* ── Hero: Claim Result Notification ── */}
      <AnimatePresence>
        {claimResult && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="glass-card-premium rounded-2xl p-5 border border-amber-500/40 shadow-[0_0_40px_rgba(251,191,36,0.15)]"
          >
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <div className="text-[10px] font-black text-amber-400 uppercase tracking-[0.4em] mb-2">
                  ✨ Cosmic Yield Received
                </div>
                <div className="flex items-center gap-4 text-sm font-bold">
                  {TOKEN_CONFIG.map((cfg) => {
                    const amount =
                      claimResult.distribution[cfg.balanceKey];
                    if (!amount || amount <= 0) return null;
                    return (
                      <motion.span
                        key={cfg.key}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", delay: 0.1 * TOKEN_CONFIG.indexOf(cfg) }}
                        className="flex items-center gap-1.5"
                      >
                        <span className={cfg.textColor}>{cfg.symbol}</span>
                        <span className="text-white/90">+{amount.toFixed(1)}</span>
                        <span className="text-white/30 text-[10px]">{cfg.label}</span>
                      </motion.span>
                    );
                  })}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-white/30 uppercase tracking-widest">Streak</div>
                <div className="text-xl font-black text-amber-400">
                  🔥 {claimResult.streakCount}d
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Status Bar: Streak + Premium + Claim ── */}
      <div className="glass-card-premium rounded-3xl p-5 border-white/8 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-5">
          {/* Live indicators */}
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            </span>
            <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">
              Live Economy
            </span>
          </div>

          {alchData && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white/[0.03] rounded-full border border-white/5">
              {alchData.isDiurnal ? (
                <FaSun className="w-3 h-3 text-amber-400" />
              ) : (
                <FaMoon className="w-3 h-3 text-blue-400" />
              )}
              <span className="text-[10px] font-bold text-white/50">
                {alchData.isDiurnal ? "Day Sect" : "Night Sect"}
              </span>
            </div>
          )}

          {alchData?.degraded && alchData.degraded.reasons.length > 0 && (
            <div
              className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 rounded-full border border-amber-500/30"
              title={alchData.degraded.reasons.map(degradedReasonLabel).join(" · ")}
            >
              <span className="text-amber-400 text-xs leading-none">⚠</span>
              <span className="text-[10px] font-black text-amber-400 uppercase tracking-wider">
                Degraded Data
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {streak && streak.currentStreak > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 rounded-full border border-amber-500/20">
              <span className="text-amber-400 text-sm">🔥</span>
              <span className="text-xs font-bold text-amber-400 tabular-nums">
                {streak.currentStreak}
              </span>
              <span className="text-[9px] text-amber-400/50 font-medium">
                day streak
              </span>
            </div>
          )}

          {canClaim ? (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { handleClaim().catch(() => {}); }}
              disabled={claiming}
              className="relative px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-[0.25em] bg-gradient-to-r from-amber-500 to-purple-600 text-white shadow-[0_0_25px_rgba(251,191,36,0.3)] hover:shadow-[0_0_40px_rgba(251,191,36,0.5)] transition-all duration-300 disabled:opacity-50 overflow-hidden alchm-shimmer"
            >
              {claiming ? (
                <span className="flex items-center gap-1.5">
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  >
                    ✦
                  </motion.span>
                  Aligning...
                </span>
              ) : (
                "Claim Cosmic Yield"
              )}
            </motion.button>
          ) : balances ? (
            <div className="px-4 py-2 rounded-full text-[9px] font-bold text-white/20 border border-white/5 uppercase tracking-widest">
              Claimed Today ✓
            </div>
          ) : null}
        </div>

        {economyError && (
          <p className="w-full text-[10px] text-red-400/80 font-medium pt-1">
            {economyError}
          </p>
        )}
      </div>

      {/* ── A-Number Hero ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 glass-card-premium rounded-3xl p-7 border-white/8">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em] mb-1">
                Total Alchemical Number
              </div>
              <div className="text-6xl font-black text-white tabular-nums tracking-tighter">
                {totalANumber.toFixed(3)}
                <span className="text-2xl text-white/20 ml-2 font-mono">A#</span>
              </div>
              <p className="text-white/20 text-xs mt-2 italic">
                Spirit + Essence + Matter + Substance — live from planetary positions
              </p>
              <QuantityContextStrip
                path="aNumber"
                value={totalANumber}
                stroke="#fbbf24"
                className="mt-3"
              />
            </div>
            <FaCoins className="w-8 h-8 text-amber-400/30" />
          </div>

          {/* Element split bar */}
          {!alchLoading && alchData && (
            <div className="mt-5">
              <div className="flex h-2 rounded-full overflow-hidden gap-0.5">
                {TOKEN_CONFIG.map((cfg) => {
                  const val = alchData.quantities[cfg.key];
                  const pct = totalANumber > 0 ? (val / totalANumber) * 100 : 25;
                  return (
                    <motion.div
                      key={cfg.key}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className={`h-full rounded-sm bg-gradient-to-r ${cfg.barColor}`}
                      title={`${cfg.label}: ${pct.toFixed(1)}%`}
                    />
                  );
                })}
              </div>
              <div className="flex justify-between mt-2">
                {TOKEN_CONFIG.map((cfg) => (
                  <span key={cfg.key} className={`text-[9px] font-bold ${cfg.textColor} uppercase tracking-widest`}>
                    {cfg.symbol}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Thermodynamics snapshot */}
        <div className="glass-card-premium rounded-3xl p-6 border-white/8 space-y-4">
          <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em]">
            Thermodynamics
          </div>
          {alchData ? (
            <>
              {[
                { label: "Heat", val: alchData.heat, color: "text-orange-400", path: "thermo.heat", stroke: "#fb923c" },
                { label: "Entropy", val: alchData.entropy, color: "text-red-400", path: "thermo.entropy", stroke: "#f43f5e" },
                { label: "Reactivity", val: alchData.reactivity, color: "text-purple-400", path: "thermo.reactivity", stroke: "#a78bfa" },
                { label: "GregsEnergy", val: alchData.energy, color: "text-emerald-400", path: "thermo.gregsEnergy", stroke: "#34d399" },
              ].map(({ label, val, color, path, stroke }) => (
                <div key={label} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-white/30 font-medium">{label}</span>
                    <span className={`text-sm font-mono font-bold ${color} tabular-nums`}>
                      {val.toFixed(4)}
                    </span>
                  </div>
                  <QuantityContextStrip
                    path={path}
                    value={val}
                    stroke={stroke}
                    showRange={false}
                    showBadgeCompact={false}
                    className="justify-end"
                  />
                </div>
              ))}
              <div className="h-px bg-white/5 mt-2" />
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-white/30 font-medium">K<sub>alchm</sub></span>
                  <span className="text-sm font-mono font-bold text-amber-400 tabular-nums">
                    {alchData.kalchm.toFixed(4)}
                  </span>
                </div>
                <QuantityContextStrip
                  path="thermo.kalchm"
                  value={alchData.kalchm}
                  stroke="#fbbf24"
                  showRange={false}
                  showBadgeCompact={false}
                  className="justify-end"
                />
              </div>
              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-white/30 font-medium">Monica</span>
                  <span className="text-sm font-mono font-bold text-pink-400 tabular-nums">
                    {alchData.monica.toFixed(4)}
                  </span>
                </div>
                <QuantityContextStrip
                  path="thermo.monica"
                  value={alchData.monica}
                  stroke="#f472b6"
                  showRange={false}
                  showBadgeCompact={false}
                  className="justify-end"
                />
              </div>
            </>
          ) : (
            <div className="animate-pulse space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-4 bg-white/5 rounded" />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Celestial Momentum (Tides) ── */}
      <MomentumTideDisplay momentum={alchData?.planetaryMomentum} />

      {/* ── 4 Token Hero Cards ── */}
      <div>
        <div className="flex items-center gap-4 mb-5">
          <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em]">
            ESMS Token Registry
          </div>
          <div className="flex-1 h-px bg-white/5" />
          <button
            onClick={() => { fetchAlchData().catch(() => {}); if (isAuthenticated) fetchBalances().catch(() => {}); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold text-white/30 border border-white/5 hover:border-white/10 hover:text-white/60 transition-all uppercase tracking-widest"
          >
            <FaSyncAlt className="w-3 h-3" />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {TOKEN_CONFIG.map((cfg, i) => {
            const liveVal = alchData?.quantities[cfg.key] ?? 0;
            const walletBal = balances?.[cfg.balanceKey] ?? 0;
            const isFlashing = debitFlash === cfg.balanceKey;
            return (
              <motion.div
                key={cfg.key}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
              >
                <TokenHeroCard
                  cfg={cfg}
                  balance={walletBal}
                  liveValue={liveVal}
                  isDebitFlashing={isFlashing}
                  alchData={alchData}
                />
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* ── Natal Chart Warning (if no balances) ── */}
      {balances && !balances.lastDailyClaimAt && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-2xl p-4 bg-amber-500/[0.07] border border-amber-500/20 flex items-start gap-3"
        >
          <span className="text-amber-400 text-lg mt-0.5">⚠</span>
          <div>
            <p className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-0.5">
              First Claim Available
            </p>
            <p className="text-[11px] text-white/40 leading-relaxed">
              Claim your first Cosmic Yield to initialize your token ledger.
              Daily yields are weighted by your natal chart. Complete birth data for optimal yields.
            </p>
          </div>
        </motion.div>
      )}
    </div>
  );
}

// ─── Section Wrapper (shared card style for non-economy tabs) ─────────────────

function SectionCard({
  title,
  subtitle,
  icon,
  gradientFrom,
  gradientTo,
  borderColor,
  children,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  gradientFrom: string;
  gradientTo: string;
  borderColor: string;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <div
      className={`rounded-3xl border ${borderColor} backdrop-blur-xl overflow-hidden`}
      style={{
        background: `linear-gradient(135deg, ${gradientFrom} 0%, ${gradientTo} 100%)`,
      }}
    >
      <div className="p-7">
        <div className="flex items-start gap-3 mb-6">
          <div className="text-2xl mt-0.5">{icon}</div>
          <div>
            <h2 className="text-xl font-black text-white">{title}</h2>
            <p className="text-sm text-white/40 mt-0.5">{subtitle}</p>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function QuantitiesPage(): React.JSX.Element {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#09090f]" />}>
      <AlchemicalStatisticsProvider defaultPeriod="month">
        <QuantitiesPageContent />
      </AlchemicalStatisticsProvider>
    </Suspense>
  );
}

function QuantitiesPageContent(): React.JSX.Element {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTab = searchParams?.get("tab") as Tab | null;

  const initialTab: Tab = urlTab && VALID_TABS.has(urlTab) ? urlTab : "economy";
  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const [autoClaim, setAutoClaim] = useState(
    searchParams?.get("claim") === "true",
  );
  const [splash, setSplash] = useState(false);

  // If the URL ever changes to claim=true while mounted, retrigger auto-claim.
  useEffect(() => {
    if (searchParams?.get("claim") === "true") {
      setAutoClaim(true);
      setActiveTab("economy");
    }
  }, [searchParams]);

  const handleAutoClaimHandled = useCallback(() => {
    setAutoClaim(false);
    // Strip the claim flag from the URL so navigating back doesn't retrigger.
    const next = new URLSearchParams(searchParams?.toString() ?? "");
    next.delete("claim");
    next.set("tab", "economy");
    router.replace(`/quantities?${next.toString()}`);
  }, [router, searchParams]);

  return (
    <div className="min-h-screen bg-[#09090f]">
      {/* Background gradient */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-950/30 via-[#09090f] to-amber-950/20" />
        <div className="absolute top-0 left-1/3 w-[600px] h-[400px] bg-purple-600/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[300px] bg-amber-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-12">

        {/* ── Page Header ── */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <div className="flex items-center gap-3 mb-3">
            <span className="w-12 h-px bg-amber-500/30" />
            <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.5em]">
              Alchm.kitchen // Transmutation Ledger
            </span>
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-white tracking-tighter leading-none mb-3 alchm-gradient-text uppercase">
            Token<br />Economy
          </h1>
          <p className="text-white/30 text-sm max-w-xl leading-relaxed">
            Live Spirit, Essence, Matter & Substance quantities drawn from real-time planetary
            positions. Every alchemical transformation is denominated in ESMS.
          </p>

          {/* ESMS legend badges */}
          <div className="flex flex-wrap gap-3 mt-6">
            {TOKEN_CONFIG.map((cfg) => (
              <div
                key={cfg.key}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full border ${cfg.borderColor} bg-white/[0.03] backdrop-blur-sm`}
              >
                <span className={`text-sm ${cfg.textColor}`}>{cfg.symbol}</span>
                <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">
                  {cfg.label}
                </span>
                <span className="text-[9px] text-white/25">= {cfg.subtitle}</span>
              </div>
            ))}
          </div>
        </motion.header>

        {/* ── Tabs ── */}
        <div className="mb-8">
          <div className="flex gap-1 p-1 bg-white/[0.03] rounded-2xl border border-white/5 overflow-x-auto scrollbar-hide">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-[0.2em] 
                  transition-all duration-300 whitespace-nowrap flex-shrink-0
                  ${activeTab === tab.id
                    ? "bg-white/10 text-white border border-white/15 shadow-inner"
                    : "text-white/30 hover:text-white/60 hover:bg-white/[0.04]"
                  }
                `}
              >
                <span>{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Tab Content ── */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === "economy" && (
              <EconomyTab
                autoClaim={autoClaim}
                onAutoClaimHandled={handleAutoClaimHandled}
                onSplash={() => setSplash(true)}
              />
            )}

            {activeTab === "kinetics" && (
              <SectionCard
                title="Kinetic Analysis"
                subtitle="ESMS velocity, acceleration, momentum, and P = IV circuit metrics"
                icon="⚡"
                gradientFrom="rgba(6,182,212,0.08)"
                gradientTo="rgba(59,130,246,0.05)"
                borderColor="border-cyan-500/20"
              >
                <Suspense fallback={<Spinner />}>
                  <AlchmKinetics />
                </Suspense>
              </SectionCard>
            )}

            {activeTab === "aspects" && (
              <SectionCard
                title="Active Aspects"
                subtitle="Major inter-planetary aspects with applying / separating status"
                icon="☌"
                gradientFrom="rgba(139,92,246,0.08)"
                gradientTo="rgba(99,102,241,0.05)"
                borderColor="border-violet-500/20"
              >
                <div className="mb-4">
                  <a
                    href="#alchm-current-placements"
                    className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-amber-300/80 hover:text-amber-200 underline underline-offset-4"
                  >
                    View Current Planetary Placements &amp; Wheel ↓
                  </a>
                </div>
                <Suspense fallback={<Spinner />}>
                  <PlanetaryAspectsDisplay />
                </Suspense>
              </SectionCard>
            )}

            {activeTab === "zodiac" && (
              <SectionCard
                title="Zodiac Wheel"
                subtitle="Interactive 360° zodiac wheel showing transiting planetary positions and agent activations"
                icon="🌌"
                gradientFrom="rgba(244,114,182,0.08)"
                gradientTo="rgba(192,132,252,0.05)"
                borderColor="border-pink-500/20"
              >
                <Suspense fallback={<Spinner />}>
                  <ZodiacWheelInteractive />
                </Suspense>
              </SectionCard>
            )}

            {activeTab === "agents" && (
              <SectionCard
                title="Planetary Agents"
                subtitle="Explore qualitative insights and consciousness synthesis from the Planetary Council"
                icon="👥"
                gradientFrom="rgba(52,211,153,0.08)"
                gradientTo="rgba(56,189,248,0.05)"
                borderColor="border-emerald-500/20"
              >
                <Suspense fallback={<Spinner />}>
                  <PlanetaryAgentsView
                    userId="demo-user"
                    selectedDate={new Date()}
                    onAgentChat={(_id, _name) => {}}
                    onGroupChat={() => {}}
                  />
                </Suspense>
              </SectionCard>
            )}

            {activeTab === "statistics" && (
              <SectionCard
                title="Statistical Atlas"
                subtitle="Means, standard deviations, and wavefunction envelopes — retroactively calculated from real planetary positions"
                icon="📊"
                gradientFrom="rgba(251,191,36,0.08)"
                gradientTo="rgba(139,92,246,0.05)"
                borderColor="border-amber-500/20"
              >
                <Suspense fallback={<Spinner />}>
                  <AlchmQuantitiesStatistics />
                </Suspense>
              </SectionCard>
            )}

            {activeTab === "trends" && (
              <div className="space-y-6">
                <Suspense fallback={<Spinner />}>
                  <TokenBalanceTrends />
                </Suspense>

                <SectionCard
                  title="Trends & Forecasts"
                  subtitle="7-day ESMS quantity history sampled every 4 h"
                  icon="📈"
                  gradientFrom="rgba(139,92,246,0.08)"
                  gradientTo="rgba(99,102,241,0.05)"
                  borderColor="border-purple-500/20"
                >
                  <Suspense fallback={<Spinner />}>
                    <AlchmQuantitiesTrends />
                  </Suspense>
                </SectionCard>

                {/* Alchemical Mathematics */}
                <div
                  className="rounded-3xl border border-indigo-500/20 backdrop-blur-xl overflow-hidden"
                  style={{ background: "linear-gradient(135deg, rgba(99,102,241,0.08) 0%, rgba(139,92,246,0.05) 100%)" }}
                >
                  <div className="p-7">
                    <div className="flex items-center gap-3 mb-6">
                      <span className="text-2xl">⚙️</span>
                      <div>
                        <h2 className="text-xl font-black text-white">Alchemical Mathematics</h2>
                        <p className="text-sm text-white/40 mt-0.5">Core formulas used in every calculation</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        {
                          emoji: "🎯", title: "A-Number",
                          color: "border-indigo-500/20", lines: [
                            { text: "A# = Spirit + Essence + Matter + Substance", mono: true, bright: false },
                            { text: "Total alchemical energy from current planetary positions.", mono: false, bright: false },
                          ]
                        },
                        {
                          emoji: "⚡", title: "Thermodynamics",
                          color: "border-green-500/20", lines: [
                            { text: "Heat = (S² + F²) / (E+M+Sub+W+A+Ea)²", mono: true, bright: false },
                            { text: "Entropy = (S² + Sub² + F² + A²) / (Ea+W)²", mono: true, bright: false },
                            { text: "GregsEnergy = Heat − Entropy × Reactivity", mono: true, bright: true },
                            { text: "Kalchm = (S^S · E^E) / (M^M · Sub^Sub)", mono: true, bright: false },
                          ]
                        },
                        {
                          emoji: "🔋", title: "P = IV Circuit",
                          color: "border-blue-500/20", lines: [
                            { text: "Q (charge) = Matter + Substance", mono: true, bright: false },
                            { text: "V (potential) = GregsEnergy / Q", mono: true, bright: false },
                            { text: "I (current) = Reactivity × Q × 0.1", mono: true, bright: false },
                            { text: "P (power) = I × V", mono: true, bright: true },
                          ]
                        },
                        {
                          emoji: "☀️", title: "Diurnal / Nocturnal Sect",
                          color: "border-amber-500/20", lines: [
                            { text: "Day 06:00–18:00 UTC → Saturn=Air, Mars=Fire …", mono: false, bright: false },
                            { text: "Night 18:00–06:00 UTC → Saturn=Earth, Mars=Water …", mono: false, bright: false },
                            { text: "Mix = 60% sign element + 40% sect element", mono: false, bright: true },
                          ]
                        },
                      ].map((block) => (
                        <div key={block.title} className={`p-4 rounded-2xl bg-white/[0.03] border ${block.color}`}>
                          <h4 className="font-bold mb-3 flex items-center gap-2 text-white/80 text-sm">
                            <span>{block.emoji}</span> {block.title}
                          </h4>
                          <div className="space-y-1.5">
                            {block.lines.map((line, i) => (
                              <p key={i} className={`text-xs ${line.mono ? "font-mono" : ""} ${line.bright ? "text-white/70 font-bold" : "text-white/35"}`}>
                                {line.text}
                              </p>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>

        {/* ── Current Planetary Placements (always visible above Historical Echoes) ── */}
        <section
          id="alchm-current-placements"
          aria-label="Current Planetary Placements"
          className="mt-16 pt-10 border-t border-white/5 scroll-mt-24 space-y-5"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <div className="flex items-baseline gap-3 flex-wrap">
              <h2 className="text-2xl font-black text-white tracking-tight">
                Current Planetary Placements
              </h2>
              <span className="text-xs text-white/50 italic">
                Live sign positions, exact degrees, dignities &amp; ESMS contributions
              </span>
            </div>
          </div>
          <Suspense fallback={<Spinner />}>
            <PlanetaryContributionsChart />
          </Suspense>
        </section>

        {/* ── Historical Echoes (always strictly after Current Planetary Placements) ── */}
        <div className="mt-16 pt-10 border-t border-white/5">
          <Suspense fallback={<Spinner />}>
            <HistoricalEchoes />
          </Suspense>
        </div>

        {/* ── Token Rain Splash overlay ── */}
        <TokenRainParticles
          trigger={splash}
          onComplete={() => setSplash(false)}
        />

        {/* ── Footer ── */}
        <footer className="mt-16 pt-8 border-t border-white/5 flex items-center justify-between">
          <p className="text-[9px] font-black text-white/10 uppercase tracking-[0.5em]">
            Transmutation Ledger v4.2 // ESMS Protocol
          </p>
          <p className="text-[9px] text-white/10 font-mono">
            Auto-refreshes every 30s
          </p>
        </footer>
      </div>
    </div>
  );
}
