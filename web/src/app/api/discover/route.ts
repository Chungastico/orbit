import { requireUser } from "@/lib/auth";
import { ApiError, handle, json } from "@/lib/http";
import { computeMatch } from "@/lib/match";
import { getStore } from "@/lib/store";
export const dynamic = "force-dynamic";

const NEW_MS = 10 * 60 * 1000;

export const GET = handle(async (req) => {
  const uid = await requireUser(req);
  const store = getStore();
  const [me, session] = await Promise.all([store.getProfile(uid), store.getPresence(uid)]);
  if (!session || Date.parse(session.expires_at) <= Date.now()) {
    throw new ApiError(404, "no_session", "No active presence session");
  }
  const scope_type = session.room_id ? "room" : "network";
  const encs = await store.listEncounters(uid, 1000);
  const firstSeen = new Map(encs.map((e) => [e.encountered_user_id, Date.parse(e.first_seen)]));
  const new_encounters = encs.filter((e) => Date.now() - Date.parse(e.first_seen) < NEW_MS).length;
  if (!session.is_visible || !me) {
    return json({ participants: [], hidden: true, stats: { active: 0, companies: 0, new_encounters }, scope_type });
  }
  const others = await store.listScope(uid, { room_id: session.room_id, network_id: session.network_id });
  const participants = others
    .map(({ presence, profile }) => ({
      user_id: profile.user_id,
      full_name: profile.full_name,
      company: profile.company,
      job_title: profile.job_title,
      linkedin_url: profile.linkedin_url,
      avatar_url: profile.avatar_url,
      interests: profile.interests,
      industry: profile.industry,
      looking_for: profile.looking_for,
      availability: profile.availability,
      last_seen: presence.last_seen,
      is_new: Date.now() - (firstSeen.get(profile.user_id) ?? 0) < NEW_MS,
      match: computeMatch(me, profile),
    }))
    .sort((a, b) => b.match.score - a.match.score);
  const companies = new Set(participants.map((p) => p.company.trim().toLowerCase()).filter(Boolean)).size;
  return json({ participants, stats: { active: participants.length, companies, new_encounters }, scope_type });
});
