import type { AuthData, CachedDiscover, Settings, Status } from "./types";

export const DEFAULT_API_BASE = "https://orbit-eight-murex-71.vercel.app";
export const DEFAULT_SETTINGS: Settings = { visible: true, paused: false, room_id: null };

interface Schema {
  apiBase: string; auth: AuthData | null; settings: Settings; lastDiscover: CachedDiscover | null;
  seenIds: string[]; status: Status; hasProfile: boolean;
}

export async function getKey<K extends keyof Schema>(k: K): Promise<Schema[K] | undefined> {
  const r = await chrome.storage.local.get(k);
  return r[k] as Schema[K] | undefined;
}
export async function setKey<K extends keyof Schema>(k: K, v: Schema[K] | undefined): Promise<void> {
  if (v === undefined) await chrome.storage.local.remove(k);
  else await chrome.storage.local.set({ [k]: v });
}
export const getApiBase = async () => ((await getKey("apiBase")) || DEFAULT_API_BASE).replace(/\/+$/, "");
export const getSettings = async (): Promise<Settings> => ({ ...DEFAULT_SETTINGS, ...((await getKey("settings")) ?? {}) });
export async function patchSettings(p: Partial<Settings>): Promise<Settings> {
  const s = { ...(await getSettings()), ...p };
  await setKey("settings", s);
  return s;
}
export function onStorageChange(cb: (changes: Record<string, chrome.storage.StorageChange>) => void) {
  const fn = (c: Record<string, chrome.storage.StorageChange>, area: string) => area === "local" && cb(c);
  chrome.storage.onChanged.addListener(fn);
  return () => chrome.storage.onChanged.removeListener(fn);
}
