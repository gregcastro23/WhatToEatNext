"use client";

/**
 * The top of /admin: one live headline number per source, each linking to
 * its detail page. Reads GET /api/admin/pulse every 30s. A section whose
 * source failed renders an em-dash with the reason, never a zero.
 *
 * @file src/components/admin/PulseStrip.tsx
 */

import React from "react";
import { fmtAgo, fmtDelta, fmtInt, fmtMoneyList, shortSha } from "@/components/admin/live/format";
import { Pill, Stat } from "@/components/admin/live/primitives";
import { useAdminResource } from "@/components/admin/live/useAdminResource";
import { PulseSchema, type PulseView } from "@/lib/admin/schemas/growth";

function TrafficTiles({ t }: { t: PulseView["traffic"] }): React.JSX.Element {
  const live = t?.status === "live";
  const reason = t ? `page_views: ${t.status}` : "traffic read failed";
  return (
    <>
      <Stat href="/admin/traffic" label="On site now" value={live ? fmtInt(t.activeNow) : null} sub={live ? `last visit ${fmtAgo(t.lastVisitAt)}` : reason} tone={live && t.activeNow > 0 ? "ok" : "neutral"} />
      <Stat href="/admin/traffic" label="Page views · 24h" value={live ? fmtInt(t.pageviews24h) : null} sub={live ? `${fmtInt(t.visitors24h)} visitors · ${fmtDelta(t.pageviews24h, t.pageviewsPrev24h) ?? "new"} vs prior 24h` : reason} />
    </>
  );
}

function GrowthTiles({ g }: { g: PulseView["growth"] }): React.JSX.Element {
  return (
    <>
      <Stat href="/admin/growth" label="Humans" value={g ? fmtInt(g.humans) : null} sub={g ? `+${g.signupsToday} today · +${g.signups7d} this week` : "growth read failed"} tone="info" />
      <Stat href="/admin/growth" label="Active humans" value={g ? `${g.dau} / ${g.wau} / ${g.mau}` : null} sub="daily / weekly / monthly" />
    </>
  );
}

function RevenueTiles({ r }: { r: PulseView["revenue"] }): React.JSX.Element {
  const sub = r ? `${r.mode === "test" ? "TEST MODE · " : ""}${r.activeSubscriptions ?? "?"} paying subs` : "Stripe read failed";
  return (
    <>
      <Stat href="/admin/revenue" label="MRR" value={r?.mrr ? fmtMoneyList(r.mrr) : null} sub={sub} tone={r?.mode === "test" ? "warn" : "info"} />
      <Stat href="/admin/revenue" label="Net · 30d" value={r?.net30d ? fmtMoneyList(r.net30d) : null} sub={r?.available ? `available ${fmtMoneyList(r.available)}` : "balance unread"} tone={r?.webhookStatus === "incident" ? "bad" : "neutral"} />
    </>
  );
}

function CodeTiles({ c }: { c: PulseView["code"] }): React.JSX.Element {
  const warnings = c?.eslintWarnings ?? null;
  return (
    <>
      <Stat href="/admin/code-health" label="ESLint warnings" value={warnings === null ? null : fmtInt(warnings)} sub={c?.readingSha ? `tsc ${c.tscErrors ?? "?"} errors · ${shortSha(c.readingSha)}` : "awaiting first CI reading"} tone={warnings === 0 ? "ok" : "neutral"} />
      <Stat href="/admin/code-health" label="Tracked lint debt" value={c?.trackedDebt == null ? null : fmtInt(c.trackedDebt)} sub={c?.ciConclusion ? `master CI: ${c.ciConclusion}` : "CI unread"} tone={c?.ciConclusion === "success" ? "ok" : "warn"} />
    </>
  );
}

function baseTileProps(b: PulseView["base"]): {
  label: string;
  value: string | null;
  sub: string;
  tone: "bad" | "warn" | "neutral";
} {
  if (!b) {
    return { label: "Base", value: null, sub: "Base read failed", tone: "neutral" };
  }
  const pending = b.claimsPending ?? 0;
  const tone = b.minterRoleOk === false || b.minterLow ? "bad" : pending > 0 ? "warn" : "neutral";
  const pendingText = `${b.claimsPending ?? "?"} claims pending`;
  const sub = b.minterRoleOk === false ? `missing MINTER_ROLE · ${pendingText}` : `minter gas · ${pendingText}`;
  return {
    label: b.chain,
    value: b.minterEth === null ? null : `${b.minterEth.toFixed(4)} ETH`,
    sub,
    tone,
  };
}

function ChainTiles({ s, b }: { s: PulseView["solana"]; b: PulseView["base"] }): React.JSX.Element {
  const solanaSub = s ? `${s.txs7d ?? "?"} program txs 7d · mainnet ${s.mainnetProgramDeployed ? "deployed" : (s.mainnetStatus ?? "not deployed")}` : "Solana read failed";
  const baseTile = baseTileProps(b);
  return (
    <>
      <Stat href="/admin/chain" label="Solana devnet" value={s ? (s.devnetReachable ? `last tx ${fmtAgo(s.lastTxAt)}` : "RPC down") : null} sub={solanaSub} tone={s?.deployerLow || s?.paused ? "warn" : "info"} />
      <Stat href="/admin/chain" {...baseTile} />
    </>
  );
}

function AgentsTiles({ a }: { a: PulseView["agents"] }): React.JSX.Element {
  const tone = !a
    ? "neutral"
    : a.creditVerdict === "INCIDENT" || a.debitVerdict === "INCIDENT" || !a.paReachable
    ? "bad"
    : a.creditVerdict === "STALLED"
    ? "warn"
    : a.creditVerdict === "UNKNOWN" && a.debitVerdict === "UNKNOWN"
    ? "neutral"
    : "ok";
  const sub = a
    ? `${a.paReachable ? "Agents online" : "Agents unreachable"} · cr: ${a.creditVerdict} · deb: ${a.debitVerdict}`
    : "agents read failed";
  return (
    <>
      <Stat
        href="/admin/agents"
        label="Agents"
        value={a ? (a.totalAgents !== null ? `${fmtInt(a.totalAgents)} registered` : "roster unread") : null}
        sub={sub}
        tone={tone}
      />
      <Stat
        href="/admin/agents"
        label="Agent sync"
        value={a ? `Credit: ${a.creditVerdict}` : null}
        sub={
          a
            ? `Debit: ${a.debitVerdict} · ${
                a.activeDeliveryEvents24h !== null
                  ? `${fmtInt(a.activeDeliveryEvents24h)} webhooks`
                  : "webhooks unread"
              }`
            : "sync bridge unread"
        }
        tone={tone}
      />
    </>
  );
}

function PulseHeader({ data, error }: { data: PulseView | null; error: string | null }): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
      <h2 className="text-lg font-bold text-gray-800">Pulse</h2>
      <div className="flex items-center gap-2 text-[11px] font-mono text-gray-500">
        {data?.deploy.sha && <span title={data.deploy.message ?? ""}>deployed {shortSha(data.deploy.sha)}</span>}
        {data && data.errors.length > 0 && <Pill tone="warn" title={data.errors.join("\n")}>{data.errors.length} source(s) failed</Pill>}
        {error && <Pill tone="bad" title={error}>refresh failed</Pill>}
      </div>
    </div>
  );
}

export default function PulseStrip({
  externalData,
  externalError,
}: {
  externalData?: PulseView | null;
  externalError?: string | null;
} = {}): React.JSX.Element {
  const standalone = externalData === undefined;
  const { data: polledData, error: polledError } = useAdminResource(
    "/api/admin/pulse",
    PulseSchema,
    30_000,
    standalone,
  );
  const data = standalone ? polledData : externalData;
  const error = standalone ? polledError : (externalError ?? null);
  return (
    <section aria-label="Live pulse">
      <PulseHeader data={data} error={error} />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <TrafficTiles t={data?.traffic ?? null} />
        <GrowthTiles g={data?.growth ?? null} />
        <RevenueTiles r={data?.revenue ?? null} />
        <CodeTiles c={data?.code ?? null} />
        <ChainTiles s={data?.solana ?? null} b={data?.base ?? null} />
        <AgentsTiles a={data?.agents ?? null} />
      </div>
    </section>
  );
}
