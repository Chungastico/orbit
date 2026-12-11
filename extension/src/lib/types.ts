export type Availability = "open" | "busy" | "away";
export interface Profile {
  full_name: string; company: string; job_title: string; linkedin_url: string;
  avatar_url: string | null; interests: string[]; industry: string | null;
  looking_for: string[]; availability: Availability;
}
export interface Participant {
  user_id: string; full_name: string; company: string; job_title: string; linkedin_url: string;
  avatar_url: string | null; interests: string[]; industry: string | null; looking_for: string[];
  availability: Availability; last_seen: string; is_new: boolean;
  match: { score: number; reasons: string[] };
}
export interface DiscoverResponse {
  participants: Participant[]; hidden?: boolean;
  stats?: { active: number; companies: number; new_encounters: number };
  scope_type?: "room" | "network";
}
export interface Encounter {
  encountered_user_id: string; first_seen: string; last_seen: string;
  profile: { full_name: string; company: string; job_title: string; linkedin_url: string; avatar_url: string | null } | null;
}
export interface AuthData {
  user_id: string; access_token: string; refresh_token: string | null; expires_at: number;
  realtime: { url: string; anon_key: string } | null;
}
export interface Settings { visible: boolean; paused: boolean; room_id: string | null }
export type Status = "live" | "polling" | "paused" | "hidden" | "offline" | "needs_profile";
export type CachedDiscover = DiscoverResponse & { fetched_at: number };
