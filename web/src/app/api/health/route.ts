import { getEnv } from "@/lib/env";
import { handle, json } from "@/lib/http";
export const dynamic = "force-dynamic";
export const GET = handle(async () => json({ ok: true, mode: getEnv().mode }));
