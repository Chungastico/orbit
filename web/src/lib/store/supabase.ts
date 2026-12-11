import { supabaseAdmin } from "../auth";
import type { Encounter, Participant, Presence, Profile, Scope } from "../types";
import type { Store } from "./index";

function chk<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(`db: ${r.error.message}`);
  return r.data;
}

export function supabaseStore(): Store {
  const db = supabaseAdmin();
  return {
    async getProfile(uid) {
      return chk(await db.from("profiles").select("*").eq("user_id", uid).maybeSingle()) as Profile | null;
    },
    async getProfiles(ids) {
      if (!ids.length) return [];
      return chk(await db.from("profiles").select("*").in("user_id", ids)) as Profile[];
    },
    async upsertProfile(uid, input) {
      return chk(
        await db.from("profiles").upsert({ ...input, user_id: uid }, { onConflict: "user_id" }).select().single(),
      ) as Profile;
    },
    async deleteUserData(uid) {
      chk(await db.from("encounters").delete().or(`user_id.eq.${uid},encountered_user_id.eq.${uid}`));
      chk(await db.from("presence_sessions").delete().eq("user_id", uid));
      chk(await db.from("profiles").delete().eq("user_id", uid));
    },
    async purgeExpired() {
      chk(await db.from("presence_sessions").delete().lte("expires_at", new Date().toISOString()));
    },
    async getPresence(uid) {
      return chk(await db.from("presence_sessions").select("*").eq("user_id", uid).maybeSingle()) as Presence | null;
    },
    async upsertPresence(uid, { network_id, room_id, is_visible, ttlSeconds }) {
      const row: Record<string, unknown> = {
        user_id: uid,
        network_id,
        room_id,
        last_seen: new Date().toISOString(),
        expires_at: new Date(Date.now() + ttlSeconds * 1000).toISOString(),
      };
      if (is_visible !== undefined) row.is_visible = is_visible;
      return chk(
        await db.from("presence_sessions").upsert(row, { onConflict: "user_id" }).select().single(),
      ) as Presence;
    },
    async deletePresence(uid) {
      chk(await db.from("presence_sessions").delete().eq("user_id", uid));
    },
    async listScope(uid, scope: Scope) {
      let q = db
        .from("presence_sessions")
        .select("*")
        .neq("user_id", uid)
        .eq("is_visible", true)
        .gt("expires_at", new Date().toISOString());
      q = scope.room_id ? q.eq("room_id", scope.room_id) : q.is("room_id", null).eq("network_id", scope.network_id);
      const sessions = chk(await q) as Presence[];
      const profiles = await this.getProfiles(sessions.map((s) => s.user_id));
      const byId = new Map(profiles.map((p) => [p.user_id, p]));
      return sessions.flatMap((presence): Participant[] => {
        const profile = byId.get(presence.user_id);
        return profile ? [{ presence, profile }] : [];
      });
    },
    async recordEncounters(uid, others) {
      if (!others.length) return;
      const ts = new Date().toISOString();
      const pairs = others.flatMap((o) => [[uid, o], [o, uid]] as const);
      // existing rows -> update last_seen; missing -> insert (keeps first_seen)
      const existing = chk(
        await db.from("encounters").select("user_id,encountered_user_id").or(`user_id.eq.${uid},encountered_user_id.eq.${uid}`),
      ) as { user_id: string; encountered_user_id: string }[];
      const have = new Set(existing.map((e) => `${e.user_id}|${e.encountered_user_id}`));
      const fresh = pairs.filter(([a, b]) => !have.has(`${a}|${b}`));
      const old = pairs.filter(([a, b]) => have.has(`${a}|${b}`));
      if (fresh.length) {
        chk(
          await db.from("encounters").upsert(
            fresh.map(([a, b]) => ({ user_id: a, encountered_user_id: b, first_seen: ts, last_seen: ts })),
            { onConflict: "user_id,encountered_user_id", ignoreDuplicates: true },
          ),
        );
      }
      for (const [a, b] of old) {
        chk(await db.from("encounters").update({ last_seen: ts }).eq("user_id", a).eq("encountered_user_id", b));
      }
    },
    async listEncounters(uid, limit = 100) {
      return chk(
        await db.from("encounters").select("*").eq("user_id", uid).order("last_seen", { ascending: false }).limit(limit),
      ) as Encounter[];
    },
    async deleteEncounters(uid) {
      chk(await db.from("encounters").delete().eq("user_id", uid));
    },
  };
}
