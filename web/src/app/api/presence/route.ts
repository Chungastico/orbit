import { requireUser } from "@/lib/auth";
import { getEnv } from "@/lib/env";
import { ApiError, handle, json, readJson } from "@/lib/http";
import { computeNetworkId, getClientIp } from "@/lib/network";
import { presenceSchema } from "@/lib/schemas";
import { getStore } from "@/lib/store";
export const dynamic = "force-dynamic";

export const POST = handle(async (req) => {
  const uid = await requireUser(req);
  const body = presenceSchema.parse(await readJson(req));
  const env = getEnv();
  const store = getStore();
  if (!(await store.getProfile(uid))) throw new ApiError(422, "profile_required", "Create a profile first");
  await store.purgeExpired();
  const network_id = computeNetworkId(env.secret, getClientIp(req.headers));
  const s = await store.upsertPresence(uid, {
    network_id,
    room_id: body.room_id,
    is_visible: body.is_visible,
    ttlSeconds: env.ttlSeconds,
  });
  const others = await store.listScope(uid, { room_id: s.room_id, network_id: s.network_id });
  if (s.is_visible && others.length) await store.recordEncounters(uid, others.map((o) => o.presence.user_id));
  return json({
    session: {
      scope_type: s.room_id ? "room" : "network",
      room_id: s.room_id,
      is_visible: s.is_visible,
      expires_at: s.expires_at,
    },
    active_count: others.length,
  });
});

export const DELETE = handle(async (req) => {
  const uid = await requireUser(req);
  await getStore().deletePresence(uid);
  return json({ ok: true });
});
