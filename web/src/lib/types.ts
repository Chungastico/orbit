export type Profile = {
  id: string;
  user_id: string;
  full_name: string;
  company: string;
  job_title: string;
  linkedin_url: string;
  avatar_url: string | null;
  interests: string[];
  industry: string | null;
  looking_for: string[];
  availability: "open" | "busy" | "away";
  created_at: string;
  updated_at: string;
};
export type ProfileInput = Omit<Profile, "id" | "user_id" | "created_at" | "updated_at">;

export type Presence = {
  id: string;
  user_id: string;
  network_id: string;
  room_id: string | null;
  last_seen: string;
  expires_at: string;
  is_visible: boolean;
};
export type Encounter = {
  id: string;
  user_id: string;
  encountered_user_id: string;
  first_seen: string;
  last_seen: string;
};
export type Scope = { room_id: string | null; network_id: string };
export type Participant = { presence: Presence; profile: Profile };
