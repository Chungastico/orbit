import { randomUUID } from "node:crypto";
import type { Encounter, Participant, Presence, Profile, Scope } from "../types";
import type { Store } from "./index";

type State = {
  profiles: Map<string, Profile>;
  presence: Map<string, Presence>;
  encounters: Map<string, Encounter>; // key user|other
};
const g = globalThis as unknown as { __orbitStore?: State };

function state(): State {
  return (g.__orbitStore ??= { profiles: new Map(), presence: new Map(), encounters: new Map() });
}
const now = () => new Date().toISOString();
const inScope = (p: Presence, s: Scope) =>
  s.room_id ? p.room_id === s.room_id : p.room_id === null && p.network_id === s.network_id;

export function memoryStore(): Store {
  const st = state();
  return {
    async getProfile(uid) {
      return st.profiles.get(uid) ?? null;
    },
    async getProfiles(ids) {
      return ids.map((i) => st.profiles.get(i)).filter((x): x is Profile => !!x);
    },
    async upsertProfile(uid, input) {
      const ex = st.profiles.get(uid);
      const p: Profile = {
        ...input,
        id: ex?.id ?? randomUUID(),
        user_id: uid,
        created_at: ex?.created_at ?? now(),
        updated_at: now(),
      };
      st.profiles.set(uid, p);
      return p;
    },
    async deleteUserData(uid) {
      st.profiles.delete(uid);
      st.presence.delete(uid);
      for (const [k, e] of st.encounters) {
        if (e.user_id === uid || e.encountered_user_id === uid) st.encounters.delete(k);
      }
    },
    async purgeExpired() {
      const t = Date.now();
      for (const [k, p] of st.presence) if (Date.parse(p.expires_at) <= t) st.presence.delete(k);
    },
    async getPresence(uid) {
      return st.presence.get(uid) ?? null;
    },
    async upsertPresence(uid, { network_id, room_id, is_visible, ttlSeconds }) {
      const ex = st.presence.get(uid);
      const p: Presence = {
        id: ex?.id ?? randomUUID(),
        user_id: uid,
        network_id,
        room_id,
        last_seen: now(),
        expires_at: new Date(Date.now() + ttlSeconds * 1000).toISOString(),
        is_visible: is_visible ?? ex?.is_visible ?? true,
      };
      st.presence.set(uid, p);
      return p;
    },
    async deletePresence(uid) {
      st.presence.delete(uid);
    },
    async listScope(uid, scope) {
      const t = Date.now();
      const out: Participant[] = [];
      for (const p of st.presence.values()) {
        if (p.user_id === uid || !p.is_visible || Date.parse(p.expires_at) <= t || !inScope(p, scope)) continue;
        const profile = st.profiles.get(p.user_id);
        if (profile) out.push({ presence: p, profile });
      }
      return out;
    },
    async recordEncounters(uid, others) {
      const ts = now();
      for (const [a, b] of others.flatMap((o) => [[uid, o], [o, uid]] as const)) {
        const k = `${a}|${b}`;
        const ex = st.encounters.get(k);
        if (ex) ex.last_seen = ts;
        else st.encounters.set(k, { id: randomUUID(), user_id: a, encountered_user_id: b, first_seen: ts, last_seen: ts });
      }
    },
    async listEncounters(uid, limit = 100) {
      return [...st.encounters.values()]
        .filter((e) => e.user_id === uid)
        .sort((a, b) => Date.parse(b.last_seen) - Date.parse(a.last_seen))
        .slice(0, limit);
    },
    async deleteEncounters(uid) {
      for (const [k, e] of st.encounters) if (e.user_id === uid) st.encounters.delete(k);
    },
  };
}
