import { classifyScoreTier, formatOverallScore } from "@/lib/cuisines/scoreScale";
import { Glyph } from "./Glyph";
import type { JSX } from "react";

export interface CuisineSignatureRow {
  id: string;
  name: string;
  /** Short locale code e.g. "MED·IT" */
  region: string;
  /** 0-1 match score against current sky */
  match: number;
  /** Four-element signature, each 0-1 */
  sig: [number, number, number, number];
  /** CSS color or var */
  color?: string;
}

export interface CuisineExplorerPanelProps {
  cuisines: CuisineSignatureRow[];
  totalEntries?: number;
  onSelect?: (id: string) => void;
}

const DEFAULT_COLOR = "var(--accent)";

function SignatureBars({ sig, color }: { sig: [number, number, number, number]; color: string }): JSX.Element {
  return (
    <div style={{ display: "flex", gap: 3, alignItems: "flex-end", height: 22 }}>
      {sig.map((v, j) => {
        const px = Math.max(2, Math.min(22, Math.round(v * 22)));
        return (
          <div
            key={j}
            style={{
              width: 4,
              height: 22,
              backgroundColor: "rgba(255,255,255,0.06)",
              borderRadius: 1,
              display: "flex",
              alignItems: "flex-end",
            }}
          >
            <div style={{ width: 4, height: px, backgroundColor: color, borderRadius: 1 }} />
          </div>
        );
      })}
    </div>
  );
}

function SignatureRowButton({
  cuisine,
  index,
  hasBorder,
  onSelect,
}: {
  cuisine: CuisineSignatureRow;
  index: number;
  hasBorder: boolean;
  onSelect?: (id: string) => void;
}): JSX.Element {
  const color = cuisine.color ?? DEFAULT_COLOR;
  const overall = cuisine.match * 100;
  return (
    <button
      type="button"
      onClick={() => onSelect?.(cuisine.id)}
      style={{
        all: "unset",
        cursor: onSelect ? "pointer" : "default",
        display: "grid",
        gridTemplateColumns: "auto 1fr auto auto auto",
        alignItems: "center",
        gap: 14,
        padding: "10px 14px",
        borderBottom: hasBorder ? "1px solid var(--line)" : "none",
        fontSize: 13,
      }}
    >
      <div className="t-mono" style={{ fontSize: 10, color: "var(--fg-mute)", width: 20 }}>
        {String(index + 1).padStart(2, "0")}
      </div>
      <div>
        <div className="t-display" style={{ fontSize: 17, color: "var(--fg)" }}>{cuisine.name}</div>
        <div className="t-mono" style={{ fontSize: 9, color: "var(--fg-mute)", letterSpacing: "0.14em" }}>
          {cuisine.region}
        </div>
      </div>
      <SignatureBars sig={cuisine.sig} color={color} />
      <div className="t-num" style={{ fontSize: 15, color: "var(--fg)", minWidth: 64, textAlign: "right", display: "flex", alignItems: "baseline", justifyContent: "flex-end", gap: 6 }}>
        <span>{formatOverallScore(overall)}</span>
        <span className="t-mono" style={{ fontSize: 10, color: "var(--fg-mute)" }}>
          {classifyScoreTier(overall).tier}
        </span>
      </div>
      <Glyph name="chevron" size={14} stroke={1.4} style={{ color: "var(--fg-mute)" }} />
    </button>
  );
}

export function CuisineExplorerPanel({
  cuisines,
  totalEntries,
  onSelect,
}: CuisineExplorerPanelProps): JSX.Element {
  const total = totalEntries ?? cuisines.length;
  return (
    <div className="alchm-panel" style={{ padding: "18px 20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
        <div>
          <div className="t-tag">CUISINE EXPLORER · TIER III</div>
          <h3 className="t-display" style={{ fontSize: 20, margin: "4px 0 0", color: "var(--fg)" }}>
            Aggregated signatures
          </h3>
        </div>
        <span className="t-mono" style={{ fontSize: 10, color: "var(--fg-mute)" }}>
          {total.toString().padStart(3, "0")} ENTRIES
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {cuisines.map((c, i) => (
          <SignatureRowButton
            key={c.id}
            cuisine={c}
            index={i}
            hasBorder={i < cuisines.length - 1}
            {...(onSelect ? { onSelect } : {})}
          />
        ))}
      </div>
    </div>
  );
}

export default CuisineExplorerPanel;
