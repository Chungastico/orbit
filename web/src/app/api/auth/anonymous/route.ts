import { signInAnonymously } from "@/lib/auth";
import { handle, json } from "@/lib/http";
export const dynamic = "force-dynamic";
export const POST = handle(async () => json(await signInAnonymously()));
