import { z } from "zod";

export const LOOKING_FOR = [
  "hiring", "job_seeking", "investing", "fundraising", "partnerships",
  "mentoring", "learning", "selling", "buying",
] as const;

export const LINKEDIN_RE = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9_\-%]+\/?$/;
export const ROOM_RE = /^[A-Z0-9]{4,8}$/;

const short = (n: number) => z.string().trim().max(n);

export const profileSchema = z.object({
  full_name: z.string().trim().min(1).max(80),
  company: short(80).default(""),
  job_title: short(80).default(""),
  linkedin_url: z.string().trim().regex(LINKEDIN_RE, "invalid linkedin url"),
  avatar_url: z
    .string()
    .trim()
    .max(500)
    .refine((v) => /^https:\/\//.test(v) && URL.canParse(v), "avatar_url must be https")
    .nullish()
    .transform((v) => v || null),
  interests: z
    .array(z.string().trim().toLowerCase().min(1).max(30))
    .max(10)
    .default([]),
  industry: z
    .string()
    .trim()
    .max(40)
    .nullish()
    .transform((v) => v || null),
  looking_for: z.array(z.enum(LOOKING_FOR)).max(5).default([]),
  availability: z.enum(["open", "busy", "away"]).default("open"),
});

export const presenceSchema = z.object({
  room_id: z
    .string()
    .nullish()
    .transform((v) => (v ? v.trim().toUpperCase() : null))
    .transform((v) => (v === "" ? null : v))
    .refine((v) => v === null || ROOM_RE.test(v), "room_id must match ^[A-Z0-9]{4,8}$"),
  is_visible: z.boolean().optional(),
});

export const refreshSchema = z.object({ refresh_token: z.string().min(1) });
