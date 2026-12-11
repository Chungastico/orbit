import { createHmac } from "node:crypto";

export function dayUTC(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function computeNetworkId(secret: string, ip: string, day = dayUTC()): string {
  return createHmac("sha256", secret).update(`${ip}|${day}`).digest("base64url").slice(0, 22);
}

/** Trusted-header IP extraction. Raw IP is never stored/logged/returned. */
export function getClientIp(headers: { get(name: string): string | null }): string {
  const first = (v: string | null) => v?.split(",")[0]?.trim() || "";
  return (
    first(headers.get("x-vercel-forwarded-for")) ||
    first(headers.get("x-real-ip")) ||
    first(headers.get("x-forwarded-for")) ||
    "local"
  );
}
