import { requireUser } from "@/lib/auth";
import { handle, json } from "@/lib/http";
import { getStore } from "@/lib/store";
export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  const uid = await requireUser(req);
  const store = getStore();
  const encs = await store.listEncounters(uid, 100);
  const profiles = await store.getProfiles(encs.map((e) => e.encountered_user_id));
  const byId = new Map(profiles.map((p) => [p.user_id, p]));
  return json({
    encounters: encs.map((e) => {
      const p = byId.get(e.encountered_user_id);
      return {
        encountered_user_id: e.encountered_user_id,
        first_seen: e.first_seen,
        last_seen: e.last_seen,
        profile: p
          ? { full_name: p.full_name, company: p.company, job_title: p.job_title, linkedin_url: p.linkedin_url, avatar_url: p.avatar_url }
          : null,
      };
    }),
  });
});
export const DELETE = handle(async (req) => {
  const uid = await requireUser(req);
  await getStore().deleteEncounters(uid);
  return json({ ok: true });
});
