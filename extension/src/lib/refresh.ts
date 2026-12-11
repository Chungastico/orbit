import { api, ApiError } from "./api";
import { getKey, getSettings, setKey } from "./storage";
import type { CachedDiscover, Status } from "./types";

export async function setStatus(s: Status) { await setKey("status", s); }

export async function setBadge(n: number) {
  await chrome.action.setBadgeText({ text: n > 0 ? String(n) : "" });
  await chrome.action.setBadgeBackgroundColor({ color: "#FF5A36" });
}

/** Heartbeat + discover. Shared by alarm and manual refresh. */
export async function refreshAll(): Promise<{ status: Status; discover: CachedDiscover | null }> {
  const settings = await getSettings();
  const cached = (await getKey("lastDiscover")) ?? null;
  if (settings.paused) { await setStatus("paused"); await setBadge(0); return { status: "paused", discover: cached }; }
  if (!(await getKey("hasProfile"))) {
    // verify against server in case storage flag is stale
    try {
      const { profile } = await api.getProfile();
      await setKey("hasProfile", !!profile);
      if (!profile) { await setStatus("needs_profile"); return { status: "needs_profile", discover: cached }; }
    } catch { await setStatus("offline"); return { status: "offline", discover: cached }; }
  }
  try {
    await api.presence({ room_id: settings.room_id, is_visible: settings.visible });
    const d = await api.discover();
    const entry: CachedDiscover = { ...d, fetched_at: Date.now() };
    await setKey("lastDiscover", entry);
    await setBadge(d.hidden ? 0 : d.stats?.active ?? d.participants.length);
    const st: Status = d.hidden || !settings.visible ? "hidden" : "polling";
    await setStatus(st);
    return { status: st, discover: entry };
  } catch (e) {
    if (e instanceof ApiError && (e.code === "profile_required" || e.status === 422)) {
      await setKey("hasProfile", false); await setStatus("needs_profile");
      return { status: "needs_profile", discover: cached };
    }
    await setStatus("offline");
    return { status: "offline", discover: cached };
  }
}

export async function leave() {
  try { await api.leavePresence(); } catch { /* ignore */ }
  await setBadge(0);
}
