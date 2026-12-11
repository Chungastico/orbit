import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { getEnv } from "./env";
import { ApiError } from "./http";

export type AuthSession = {
  user_id: string;
  access_token: string;
  refresh_token: string | null;
  expires_at: number;
  realtime: { url: string; anon_key: string } | null;
};

function sig(secret: string, userId: string) {
  return createHmac("sha256", secret).update(`token|${userId}`).digest("base64url");
}

export function signMemoryToken(secret: string, userId: string) {
  return `orbit.${userId}.${sig(secret, userId)}`;
}

export function verifyMemoryToken(secret: string, token: string): string | null {
  const m = /^orbit\.([0-9a-f-]{36})\.([A-Za-z0-9_-]+)$/.exec(token);
  if (!m) return null;
  const a = Buffer.from(m[2]);
  const b = Buffer.from(sig(secret, m[1]));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return m[1];
}

export function supabaseAdmin() {
  const e = getEnv();
  return createClient(e.supabaseUrl, e.serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
function supabaseAnon() {
  const e = getEnv();
  return createClient(e.supabaseUrl, e.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

function fromSupabase(s: { access_token: string; refresh_token: string; expires_at?: number; user: { id: string } }): AuthSession {
  const e = getEnv();
  return {
    user_id: s.user.id,
    access_token: s.access_token,
    refresh_token: s.refresh_token,
    expires_at: s.expires_at ?? Math.floor(Date.now() / 1000) + 3600,
    realtime: { url: e.supabaseUrl, anon_key: e.anonKey },
  };
}

export async function signInAnonymously(): Promise<AuthSession> {
  const e = getEnv();
  if (e.mode === "memory") {
    const id = randomUUID();
    return {
      user_id: id,
      access_token: signMemoryToken(e.secret, id),
      refresh_token: null,
      expires_at: Math.floor(Date.now() / 1000) + 10 * 365 * 86400,
      realtime: null,
    };
  }
  const { data, error } = await supabaseAnon().auth.signInAnonymously();
  if (error || !data.session) throw new ApiError(400, "auth_failed", error?.message ?? "Anonymous sign-in failed");
  return fromSupabase(data.session);
}

export async function refreshSession(refreshToken: string): Promise<AuthSession> {
  const e = getEnv();
  if (e.mode === "memory") throw new ApiError(400, "not_supported", "Memory-mode tokens do not expire");
  const { data, error } = await supabaseAnon().auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) throw new ApiError(401, "unauthorized", "Invalid refresh token");
  return fromSupabase(data.session);
}

export async function requireUser(req: Request): Promise<string> {
  const h = req.headers.get("authorization") ?? "";
  const m = /^Bearer\s+(.+)$/i.exec(h);
  if (!m) throw new ApiError(401, "unauthorized", "Missing bearer token");
  const e = getEnv();
  if (e.mode === "memory") {
    const id = verifyMemoryToken(e.secret, m[1].trim());
    if (!id) throw new ApiError(401, "unauthorized", "Invalid token");
    return id;
  }
  const { data, error } = await supabaseAdmin().auth.getUser(m[1].trim());
  if (error || !data.user) throw new ApiError(401, "unauthorized", "Invalid token");
  return data.user.id;
}
