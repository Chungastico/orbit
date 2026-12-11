import { getApiBase, getKey, setKey } from "./storage";
import type { AuthData, DiscoverResponse, Encounter, Profile } from "./types";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
const isNetwork = (e: unknown) => !(e instanceof ApiError);

async function raw(path: string, init: RequestInit & { token?: string } = {}) {
  const base = await getApiBase();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  const res = await fetch(base + path, { ...init, headers });
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* ignore */ }
  if (!res.ok) throw new ApiError(res.status, data?.error ?? "http_" + res.status, data?.message ?? res.statusText);
  return data;
}

let authPromise: Promise<AuthData> | null = null;
export function authenticate(force = false): Promise<AuthData> {
  if (!authPromise) {
    authPromise = (async () => {
      const cur = await getKey("auth");
      if (cur && !force && (!cur.expires_at || cur.expires_at * 1000 > Date.now() + 60_000)) return cur;
      if (cur?.refresh_token && !force) {
        try {
          const a = (await raw("/api/auth/refresh", { method: "POST", body: JSON.stringify({ refresh_token: cur.refresh_token }) })) as AuthData;
          await setKey("auth", a); return a;
        } catch { /* fall through */ }
      }
      const a = (await raw("/api/auth/anonymous", { method: "POST", body: "{}" })) as AuthData;
      await setKey("auth", a);
      return a;
    })().finally(() => { authPromise = null; });
  }
  return authPromise;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let auth = await authenticate();
  const go = () => raw(path, { method, token: auth.access_token, body: body === undefined ? undefined : JSON.stringify(body) });
  try { return await go(); }
  catch (e) {
    if (e instanceof ApiError && e.status === 401) { auth = await authenticate(true); return await go(); }
    throw e;
  }
}

export const api = {
  health: () => raw("/api/health") as Promise<{ ok: boolean; mode: string }>,
  getProfile: () => call<{ profile: Profile | null }>("GET", "/api/profile"),
  saveProfile: (p: Profile) => call<{ profile: Profile }>("POST", "/api/profile", p),
  deleteProfile: () => call<{ ok: true }>("DELETE", "/api/profile"),
  presence: (b: { room_id?: string | null; is_visible?: boolean }) =>
    call<{ session: { scope_type: string; room_id: string | null; is_visible: boolean; expires_at: string }; active_count: number }>("POST", "/api/presence", b),
  leavePresence: () => call<{ ok: true }>("DELETE", "/api/presence"),
  discover: () => call<DiscoverResponse>("GET", "/api/discover"),
  encounters: () => call<{ encounters: Encounter[] }>("GET", "/api/encounters"),
  clearEncounters: () => call<{ ok: true }>("DELETE", "/api/encounters"),
};
export { isNetwork };

export const LINKEDIN_PROFILE_RE = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9_\-%]+\/?$/;
export const isSafeLinkedIn = (u: string) => /^https:\/\/((www|[a-z]{2,3})\.)?linkedin\.com\//.test(u);
export function openLinkedIn(u: string) {
  if (!isSafeLinkedIn(u)) return;
  if (typeof chrome !== "undefined" && chrome.tabs?.create) chrome.tabs.create({ url: u });
  else window.open(u, "_blank", "noopener");
}
