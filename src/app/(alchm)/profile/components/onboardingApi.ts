import { readJson } from "@/lib/api/json";
import { SyncAgentsProfileClientResponseSchema } from "@/lib/validation/apiSchemas";
import {
  ServerProfileResponseSchema,
  OnboardingApiResponseSchema,
  QuestReportResponseSchema,
} from "@/lib/validation/serviceResponseSchemas";
import {
  toDomainBirthData,
  toDomainNatalChart,
} from "@/lib/validation/userProfileResponseSchemas";
import type { BirthData, NatalChart } from "@/types/natalChart";
import { getBirthLocationLabel } from "@/utils/astrology/birthDisplay";
import { wallClockInputToIso } from "@/utils/astrology/ianaZone";
import {
  type UserPreferences,
  type UserProfileData,
  type LocationData,
  DEFAULT_PREFERENCES,
} from "./types";

export function getStorageItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(key);
}

export function parseStoredProfile(
  stored: string | null,
  userId?: string,
  userName?: string | null,
  userEmail?: string | null,
): UserProfileData | null {
  if (!stored) return null;
  try {
    const parsed = JSON.parse(stored) as UserProfileData;
    if (parsed.natalChart) {
      const resolvedUserId = parsed.userId ?? userId;
      const resolvedName = parsed.name ?? (userName ?? undefined);
      const resolvedEmail = parsed.email ?? (userEmail ?? undefined);
      return {
        ...parsed,
        ...(resolvedUserId ? { userId: resolvedUserId } : {}),
        ...(resolvedName ? { name: resolvedName } : {}),
        ...(resolvedEmail ? { email: resolvedEmail } : {}),
      };
    }
  } catch {
    // Parse error ignored
  }
  return null;
}

export function loadInitialPreferences(): UserPreferences {
  const storedPrefs = getStorageItem("userFoodPreferences");
  if (storedPrefs) {
    try {
      return JSON.parse(storedPrefs) as UserPreferences;
    } catch {
      // Corrupt localStorage, fall back to initial
    }
  }
  return DEFAULT_PREFERENCES;
}

export async function fetchServerProfile(): Promise<{ profile: UserProfileData | null; serverLoaded: boolean }> {
  try {
    const res = await fetch("/api/user/profile", { credentials: "include" });
    if (res.ok) {
      const data = await readJson(res, { parse: ServerProfileResponseSchema.parse });
      if (data.success) return { profile: data.profile, serverLoaded: true };
    }
  } catch {
    // Ignore network errors
  }
  return { profile: null, serverLoaded: false };
}

function buildOnboardingBirthData(
  birthLocation: LocationData,
  birthDateTime: string,
  timezoneOverride?: string,
): BirthData {
  const normalizedDateTime = wallClockInputToIso(birthDateTime) ?? birthDateTime;
  const trimmedLocation = getBirthLocationLabel(birthLocation.displayName);
  const resolvedTz =
    (typeof timezoneOverride === "string" && timezoneOverride.trim()) ||
    (typeof birthLocation.timezone === "string" && birthLocation.timezone.trim()) ||
    undefined;
  return {
    dateTime: normalizedDateTime,
    latitude: birthLocation.latitude,
    longitude: birthLocation.longitude,
    ...(resolvedTz ? { timezone: resolvedTz } : {}),
    ...(trimmedLocation ? { location: trimmedLocation } : {}),
  };
}

export async function executeOnboarding(
  email: string,
  name: string,
  birthLocation: LocationData,
  birthDateTime: string,
  timezoneOverride?: string,
): Promise<{ success: boolean; message?: string; natalChart?: NatalChart; birthData: BirthData }> {
  const birthData = buildOnboardingBirthData(birthLocation, birthDateTime, timezoneOverride);
  const response = await fetch("/api/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, name, birthData }),
  });

  if (!response.ok) {
    if (response.status === 401) {
      return { success: false, message: "Your session has expired. Please log out and sign in again.", birthData };
    }
    let serverMessage = `Server error (${response.status})`;
    try {
      const parsed = await readJson(response, { parse: OnboardingApiResponseSchema.parse });
      if (parsed.message) serverMessage = parsed.message;
    } catch { /* leave generic HTTP status message */ }
    return { success: false, message: serverMessage, birthData };
  }

  const result = await readJson(response, { parse: OnboardingApiResponseSchema.parse });
  return {
    success: Boolean(result.success),
    ...(result.message ? { message: result.message } : {}),
    ...(result.natalChart ? { natalChart: result.natalChart } : {}),
    birthData: result.natalChart?.birthData ?? birthData,
  };
}

export async function syncProfileChartFromAgents(): Promise<{
  success: boolean;
  found?: boolean;
  message?: string;
  natalChart?: NatalChart;
  birthData?: BirthData;
  name?: string;
}> {
  try {
    const response = await fetch("/api/user/profile/sync-agents", { method: "POST", credentials: "include" });
    const parsed = await readJson(response, { parse: (v) => SyncAgentsProfileClientResponseSchema.parse(v) });
    if (!response.ok || !parsed.success) {
      return {
        success: false,
        ...(parsed.found !== undefined ? { found: parsed.found } : {}),
        message: parsed.message ?? `Sync failed (${response.status})`,
      };
    }

    const rawChart = parsed.natalChart ? toDomainNatalChart(parsed.natalChart) : undefined;
    const rawBirth = parsed.birthData ? toDomainBirthData(parsed.birthData) : rawChart?.birthData;
    const rec = parsed.profile;
    const profileName = rec && typeof rec.name === "string" && rec.name.trim() ? rec.name.trim() : undefined;

    return {
      success: true,
      found: true,
      ...(rawChart ? { natalChart: rawChart } : {}),
      ...(rawBirth ? { birthData: rawBirth } : {}),
      ...(profileName ? { name: profileName } : {}),
    };
  } catch (err: unknown) {
    return { success: false, message: err instanceof Error ? err.message : "Unable to sync from Planetary Agents" };
  }
}

export function triggerQuestReward(updatedPrefs: UserPreferences): void {
  const essentialsFilled =
    updatedPrefs.preferredCuisines.length > 0 &&
    Boolean(updatedPrefs.spicePreference) &&
    Boolean(updatedPrefs.complexity);

  if (!essentialsFilled) return;
  fetch("/api/quests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ event: "preferences_complete" }),
  })
    .then((res) => (res.ok ? readJson(res, { parse: QuestReportResponseSchema.parse }) : null))
    .then((data) => {
      if (data?.success && data.completedQuests.length > 0 && typeof window !== "undefined") {
        import("@/hooks/useTokenEconomy")
          .then(({ emitTokenEconomyUpdate }) => {
            emitTokenEconomyUpdate({ source: "quest", credits: { spirit: 25, essence: 25, matter: 25, substance: 25 } });
          })
          .catch(() => {});
      }
    })
    .catch(() => {});
}
