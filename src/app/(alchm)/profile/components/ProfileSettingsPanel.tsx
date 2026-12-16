import { signOut } from "next-auth/react";
import React from "react";
import type { NatalChart } from "@/types/natalChart";
import { formatBirthCoordinatesSummary } from "@/utils/astrology/birthDisplay";
import type { UserPreferences } from "./types";

interface ProfileSettingsPanelProps {
  sessionUser?: { name?: string | null; email?: string | null; role?: string };
  displayName?: string;
  natalChart: NatalChart;
  preferences: UserPreferences;
  isOperator?: boolean;
  onEditBirthData: () => void;
  onEditPreferences: () => void;
  onSyncFromAgents?: () => void;
  isSyncingAgents?: boolean;
  syncStatusMessage?: string | null;
}

const IdentityCard: React.FC<{ rows: Array<{ label: string; value: string }> }> = ({ rows }) => (
  <div className="glass-card-premium rounded-3xl p-7 border-white/8">
    <h3 className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em] mb-5">Alchemical Identity</h3>
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between py-2 border-b border-white/[0.04] last:border-0">
          <span className="text-xs text-white/30">{r.label}</span>
          <span className={`text-xs font-semibold ${r.label === "Access" ? "text-amber-400" : "text-white/80"}`}>{r.value}</span>
        </div>
      ))}
    </div>
  </div>
);

const TemporalOriginCard: React.FC<{
  summaryLine: string | null;
  locationLabel: string | null;
  coordinatesLabel: string | null;
  timezoneWithOffsetLabel: string | null;
  onEditBirthData: () => void;
  onSyncFromAgents?: () => void;
  isSyncingAgents?: boolean;
  syncStatusMessage?: string | null;
}> = (p) => (
  <div className="glass-card-premium rounded-3xl p-7 border-white/8">
    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
      <h3 className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em]">Temporal Origin</h3>
      <div className="flex items-center gap-3">
        {p.onSyncFromAgents && (
          <button type="button" disabled={p.isSyncingAgents} onClick={p.onSyncFromAgents} className="text-[10px] font-black text-amber-300 hover:text-amber-200 uppercase tracking-[0.2em] transition-colors disabled:opacity-50">
            {p.isSyncingAgents ? "Syncing..." : "Import from Planetary Agents"}
          </button>
        )}
        <button type="button" onClick={p.onEditBirthData} className="text-[10px] font-black text-purple-400 hover:text-purple-300 uppercase tracking-[0.25em] transition-colors">
          Recalibrate
        </button>
      </div>
    </div>
    {p.summaryLine && <p className="text-sm text-white/85 font-medium mb-2">{p.summaryLine}</p>}
    <div className="flex flex-wrap items-center gap-2 text-[10px] text-white/40 font-mono">
      {p.coordinatesLabel && <span>{p.coordinatesLabel}</span>}
      {p.timezoneWithOffsetLabel && <span className="px-2 py-0.5 rounded bg-white/5 text-purple-300/85">{p.timezoneWithOffsetLabel}</span>}
      {!p.locationLabel && (
        <button type="button" onClick={p.onEditBirthData} className="px-2.5 py-0.5 rounded-full border border-amber-400/35 bg-amber-500/15 text-amber-200 font-sans font-bold uppercase tracking-wider hover:bg-amber-500/25 transition-colors">
          Set birth city
        </button>
      )}
    </div>
    {p.syncStatusMessage && <p role="status" className="mt-3 text-xs text-emerald-300">{p.syncStatusMessage}</p>}
  </div>
);

const CulinaryVectorsCard: React.FC<{ preferences: UserPreferences; onEditPreferences: () => void }> = ({
  preferences,
  onEditPreferences,
}) => (
  <div className="glass-card-premium rounded-3xl p-7 border-white/8">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em]">Culinary Vectors</h3>
      <button type="button" onClick={onEditPreferences} className="text-[10px] font-black text-purple-400 hover:text-purple-300 uppercase tracking-[0.25em] transition-colors">Reconfigure</button>
    </div>
    <div className="space-y-2 text-xs text-white/50">
      {preferences.dietaryRestrictions.length > 0 && <p>Dietary: <span className="text-white/80">{preferences.dietaryRestrictions.join(", ")}</span></p>}
      {preferences.preferredCuisines.length > 0 && <p>Cuisines: <span className="text-white/80">{preferences.preferredCuisines.join(", ")}</span></p>}
      <div className="flex gap-6">
        <p>Spice: <span className="text-white/80 capitalize">{preferences.spicePreference}</span></p>
        <p>Complexity: <span className="text-white/80 capitalize">{preferences.complexity}</span></p>
      </div>
    </div>
  </div>
);

export const ProfileSettingsPanel: React.FC<ProfileSettingsPanelProps> = (props) => {
  const { sessionUser, displayName, natalChart, preferences, isOperator = false, onEditBirthData, onEditPreferences, onSyncFromAgents, isSyncingAgents = false, syncStatusMessage } = props;
  const birthSummary = formatBirthCoordinatesSummary(natalChart.birthData);
  const trimmedDisplay = displayName?.trim() ? displayName.trim() : undefined;
  const trimmedSession = sessionUser?.name?.trim() ? sessionUser.name.trim() : undefined;

  const rows = [
    { label: "Name", value: trimmedDisplay ?? trimmedSession ?? "—" },
    { label: "Email", value: sessionUser?.email ?? "—" },
    { label: "Access", value: isOperator ? "Operator / Admin" : "Registered Practitioner" },
    { label: "Dominant Element", value: natalChart.dominantElement },
    { label: "Dominant Modality", value: natalChart.dominantModality },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      <IdentityCard rows={rows} />
      <TemporalOriginCard
        summaryLine={birthSummary.summaryLine}
        locationLabel={birthSummary.locationLabel}
        coordinatesLabel={birthSummary.coordinatesLabel}
        timezoneWithOffsetLabel={birthSummary.timezoneWithOffsetLabel}
        onEditBirthData={onEditBirthData}
        {...(onSyncFromAgents ? { onSyncFromAgents } : {})}
        isSyncingAgents={isSyncingAgents}
        {...(syncStatusMessage !== undefined ? { syncStatusMessage } : {})}
      />
      <CulinaryVectorsCard preferences={preferences} onEditPreferences={onEditPreferences} />
      <div className="flex justify-center pt-2">
        <button type="button" onClick={(): void => { signOut({ callbackUrl: "/" }).catch(() => {}); }} className="px-8 py-3 bg-red-500/8 text-red-400 rounded-full hover:bg-red-500/15 transition-all text-[10px] font-black uppercase tracking-[0.2em] border border-red-500/15">
          Sign Out
        </button>
      </div>
    </div>
  );
};
