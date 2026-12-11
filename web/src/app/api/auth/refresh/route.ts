import { refreshSession } from "@/lib/auth";
import { handle, json, readJson } from "@/lib/http";
import { refreshSchema } from "@/lib/schemas";
export const dynamic = "force-dynamic";
export const POST = handle(async (req) => {
  const { refresh_token } = refreshSchema.parse(await readJson(req));
  return json(await refreshSession(refresh_token));
});
