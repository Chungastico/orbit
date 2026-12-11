import { requireUser } from "@/lib/auth";
import { handle, json, readJson } from "@/lib/http";
import { profileSchema } from "@/lib/schemas";
import { getStore } from "@/lib/store";
export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  const uid = await requireUser(req);
  return json({ profile: await getStore().getProfile(uid) });
});
export const POST = handle(async (req) => {
  const uid = await requireUser(req);
  const input = profileSchema.parse(await readJson(req));
  return json({ profile: await getStore().upsertProfile(uid, input) });
});
export const DELETE = handle(async (req) => {
  const uid = await requireUser(req);
  await getStore().deleteUserData(uid);
  return json({ ok: true });
});
