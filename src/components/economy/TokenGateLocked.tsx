"use client";

/**
 * The locked face of TokenGate: the unlock prompt, the server's price quote,
 * any refusal, and the actions. Purely presentational; useTokenGate owns state.
 *
 * @file src/components/economy/TokenGateLocked.tsx
 */

import React, { type CSSProperties, type ReactNode } from "react";
import type { Coins } from "@/lib/economy/purchaseQuote";

interface TokenGateLockedProps {
  featureName: string;
  showPreview: boolean;
  /** The server's quote for this user; nothing is shown without one. */
  price: Coins | null;
  error: string | null;
  purchasing: boolean;
  onPurchase: () => Promise<void>;
  children: ReactNode;
}

type Axis = keyof Coins;

const AXES: readonly Axis[] = ["spirit", "essence", "matter", "substance"];

const TOKEN_ICONS: Record<Axis, { symbol: string; color: string }> = {
  spirit: { symbol: "🝇", color: "#f59e0b" },
  essence: { symbol: "🝑", color: "#8b5cf6" },
  matter: { symbol: "🝙", color: "#10b981" },
  substance: { symbol: "🝉", color: "#3b82f6" },
};

function panelStyle(showPreview: boolean): CSSProperties {
  return {
    position: showPreview ? "absolute" : "relative",
    inset: showPreview ? 0 : undefined,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "clamp(1rem, 3vw, 2rem)",
    textAlign: "center",
    background: showPreview
      ? "rgba(0, 0, 0, 0.75)"
      : "linear-gradient(135deg, rgba(139, 92, 246, 0.08), rgba(245, 158, 11, 0.08))",
    borderRadius: "1.5rem",
    border: "1px solid rgba(139, 92, 246, 0.2)",
    minHeight: showPreview ? undefined : "160px",
    backdropFilter: showPreview ? "blur(8px)" : undefined,
    width: "100%",
  };
}

function GateIntro({ featureName, showPreview }: { featureName: string; showPreview: boolean }): React.ReactElement {
  return (
    <>
      {/* Lock icon */}
      <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem", filter: "drop-shadow(0 0 8px rgba(139, 92, 246, 0.4))" }}>
        🔮
      </div>
      <div
        style={{
          fontSize: "1rem",
          fontWeight: 700,
          marginBottom: "0.5rem",
          color: showPreview ? "#e5e7eb" : "inherit",
          letterSpacing: "0.05em",
          textTransform: "uppercase",
        }}
      >
        Unlock {featureName}
      </div>
      <p
        style={{
          opacity: 0.6,
          marginBottom: "1rem",
          maxWidth: 400,
          fontSize: "0.85rem",
          lineHeight: 1.5,
          color: showPreview ? "#d1d5db" : "inherit",
        }}
      >
        Spend your ESMS tokens to access {featureName}, or claim your daily
        Cosmic Yield to earn more tokens.
      </p>
    </>
  );
}

function PricePill({ axis, amount, showPreview }: { axis: Axis; amount: number; showPreview: boolean }): React.ReactElement {
  const icon = TOKEN_ICONS[axis];
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.35rem",
        padding: "0.375rem 0.75rem",
        borderRadius: "9999px",
        background: "rgba(255,255,255,0.05)",
        border: `1px solid ${icon.color}33`,
        fontSize: "0.8rem",
        fontWeight: 600,
      }}
    >
      <span style={{ color: icon.color }}>{icon.symbol}</span>
      <span style={{ color: showPreview ? "#e5e7eb" : "inherit" }}>{amount.toFixed(2)}</span>
      <span
        style={{
          textTransform: "capitalize",
          fontSize: "0.7rem",
          opacity: 0.6,
          color: showPreview ? "#d1d5db" : "inherit",
        }}
      >
        {axis}
      </span>
    </div>
  );
}

/** The quoted price, one pill per axis it charges. */
function GatePrice({ price, showPreview }: { price: Coins | null; showPreview: boolean }): React.ReactElement | null {
  const charged = price ? AXES.filter((axis) => price[axis] > 0) : [];
  if (!price || charged.length === 0) return null;
  return (
    <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap", marginBottom: "1rem" }}>
      {charged.map((axis) => (
        <PricePill key={axis} axis={axis} amount={price[axis]} showPreview={showPreview} />
      ))}
    </div>
  );
}

function GateError({ error }: { error: string | null }): React.ReactElement | null {
  if (!error) return null;
  return (
    <div
      style={{
        color: "#ef4444",
        fontSize: "0.8rem",
        marginBottom: "0.75rem",
        padding: "0.5rem 1rem",
        background: "rgba(239, 68, 68, 0.1)",
        borderRadius: "0.5rem",
        border: "1px solid rgba(239, 68, 68, 0.2)",
      }}
    >
      {error}
    </div>
  );
}

function unlockStyle(purchasing: boolean): CSSProperties {
  return {
    padding: "0.625rem 1rem",
    fontWeight: 600,
    fontSize: "0.85rem",
    background: purchasing ? "rgba(139, 92, 246, 0.5)" : "linear-gradient(135deg, #7c3aed, #f59e0b)",
    color: "white",
    border: "none",
    borderRadius: "0.75rem",
    cursor: purchasing ? "not-allowed" : "pointer",
    transition: "all 0.2s",
    boxShadow: "0 4px 12px rgba(124, 58, 237, 0.3)",
    minWidth: "180px",
  };
}

function yieldLinkStyle(showPreview: boolean): CSSProperties {
  return {
    padding: "0.625rem 1.5rem",
    fontWeight: 500,
    fontSize: "0.85rem",
    background: "transparent",
    color: showPreview ? "#d1d5db" : "inherit",
    border: "1px solid rgba(255,255,255,0.2)",
    borderRadius: "0.75rem",
    textDecoration: "none",
    cursor: "pointer",
    transition: "all 0.2s",
    minWidth: "180px",
  };
}

interface GateActionsProps {
  purchasing: boolean;
  showPreview: boolean;
  onPurchase: () => Promise<void>;
}

function GateActions({ purchasing, showPreview, onPurchase }: GateActionsProps): React.ReactElement {
  return (
    <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
      <button
        onClick={() => {
          onPurchase().catch(() => undefined);
        }}
        disabled={purchasing}
        style={unlockStyle(purchasing)}
      >
        {purchasing ? "Unlocking..." : "🔮 Unlock with Tokens"}
      </button>
      <a href="/vessel" style={yieldLinkStyle(showPreview)}>
        ✨ Claim Daily Yield
      </a>
    </div>
  );
}

export function TokenGateLocked(props: TokenGateLockedProps): React.ReactElement {
  const { featureName, showPreview, price, error, purchasing, onPurchase, children } = props;
  return (
    <div style={{ position: "relative", width: "100%" }}>
      {showPreview && (
        <div
          style={{ filter: "blur(6px)", pointerEvents: "none", userSelect: "none", opacity: 0.35 }}
          aria-hidden="true"
        >
          {children}
        </div>
      )}
      <div style={panelStyle(showPreview)}>
        <GateIntro featureName={featureName} showPreview={showPreview} />
        <GatePrice price={price} showPreview={showPreview} />
        <GateError error={error} />
        <GateActions purchasing={purchasing} showPreview={showPreview} onPurchase={onPurchase} />
      </div>
    </div>
  );
}
