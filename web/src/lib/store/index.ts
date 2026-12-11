import { getEnv } from "../env";
import type { Encounter, Participant, Presence, Profile, ProfileInput, Scope } from "../types";
import { memoryStore } from "./memory";
import { supabaseStore } from "./supabase";

export interface Store {
  getProfile(userId: string): Promise<Profile | null>;
  getProfiles(userIds: string[]): Promise<Profile[]>;
  upsertProfile(userId: string, input: ProfileInput): Promise<Profile>;
  /** deletes profile, presence, encounters (both directions) */
  deleteUserData(userId: string): Promise<void>;
  purgeExpired(): Promise<void>;
  getPresence(userId: string): Promise<Presence | null>;
  upsertPresence(
    userId: string,
    p: { network_id: string; room_id: string | null; is_visible?: boolean; ttlSeconds: number },
  ): Promise<Presence>;
  deletePresence(userId: string): Promise<void>;
  /** visible, non-expired, same-scope others with profiles */
  listScope(userId: string, scope: Scope): Promise<Participant[]>;
  recordEncounters(userId: string, otherIds: string[]): Promise<void>;
  listEncounters(userId: string, limit?: number): Promise<Encounter[]>;
  deleteEncounters(userId: string): Promise<void>;
}

export function getStore(): Store {
  return getEnv().mode === "supabase" ? supabaseStore() : memoryStore();
}
