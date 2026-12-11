const first = (...v: (string | undefined)[]) => v.find((x) => x && x.trim() !== "")?.trim();

const DEV_SECRET = "orbit-dev-secret-not-for-production-use-0123456789";

export function getEnv() {
  const supabaseUrl = first(process.env.SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKey = first(
    process.env.SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  const serviceKey = first(process.env.SUPABASE_SERVICE_ROLE_KEY, process.env.SUPABASE_SECRET_KEY);
  const forceMemory = process.env.ORBIT_MODE === "memory";
  const mode: "supabase" | "memory" =
    !forceMemory && supabaseUrl && anonKey && serviceKey ? "supabase" : "memory";

  let secret = process.env.ORBIT_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ORBIT_SECRET (>=32 chars) is required in production");
    }
    secret = DEV_SECRET;
  }
  const ttl = parseInt(process.env.PRESENCE_TTL_SECONDS ?? "", 10);
  return {
    mode,
    supabaseUrl: supabaseUrl as string,
    anonKey: anonKey as string,
    serviceKey: serviceKey as string,
    secret,
    ttlSeconds: Number.isFinite(ttl) && ttl > 0 ? ttl : 90,
    allowedOrigins: (process.env.ALLOWED_ORIGINS ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
}
