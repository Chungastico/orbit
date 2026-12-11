# Orbit — Shared Contract (source of truth for all agents)

## Repo layout
```
/web            Next.js 15 App Router + TS + Tailwind + shadcn/ui. API routes + small web panel (landing + /status). Deploys to Vercel.
/extension      Chrome MV3 extension. Vite + React + TS + Tailwind, shadcn-style components (copied locally), lucide-react. Build output: /extension/dist (load unpacked).
/supabase/migrations/0001_init.sql
/tests          e2e test script (node, no deps beyond node 24 fetch) against a running /web in memory mode.
.env.example, README.md, docs/DEPLOY.md, docs/LIMITATIONS.md
```

## Backend modes
- **supabase mode**: when `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` are set. Postgres via supabase-js with service role (server only). Auth = Supabase anonymous auth.
- **memory mode**: when they are not set (local dev + tests). In-memory store on `globalThis.__orbitStore`. Auth tokens = HMAC-signed `orbit.<userId>.<sig>` with `ORBIT_SECRET`. Same API, same behavior. Never fake participants.

`ORBIT_SECRET` (required, ≥32 chars; dev fallback allowed only when NODE_ENV!=='production') is used for network HMAC and memory-mode tokens.

## Auth
All endpoints except `POST /api/auth/anonymous` and `GET /api/health` need `Authorization: Bearer <access_token>`.

### POST /api/auth/anonymous  → 200
Supabase mode: server calls `supabase.auth.signInAnonymously()` with anon key, returns its session. Memory mode: new uuid + signed token.
```json
{ "user_id": "uuid", "access_token": "…", "refresh_token": "…|null", "expires_at": 1730000000,
  "realtime": { "url": "https://xxx.supabase.co", "anon_key": "…" } | null }
```
### POST /api/auth/refresh  body `{refresh_token}` → same shape (supabase mode only; memory mode tokens don't expire → returns 400 not_supported).

Backend verifies tokens: supabase mode `admin.auth.getUser(token)`; memory mode HMAC check.

## Network identity
`network_id = base64url(HMAC_SHA256(ORBIT_SECRET, ip + "|" + YYYY-MM-DD(UTC)))` truncated to 22 chars.
IP from trusted headers in order: `x-vercel-forwarded-for` (first), `x-real-ip`, `x-forwarded-for` (first), else `"local"`. Raw IP is NEVER stored or logged or returned.

## Scope
A presence session is in scope `room:<CODE>` if `room_id` set, otherwise `net:<network_id>`. Two users discover each other only if same scope, both `is_visible=true`, `expires_at > now()`, and not paused. Room codes: `^[A-Z0-9]{4,8}$` (normalize uppercase).

## Presence TTL
`PRESENCE_TTL_SECONDS = 90`. Extension heartbeats every 30s via `chrome.alarms` (periodInMinutes 0.5). Expired sessions are excluded from discover and lazily deleted on each POST /api/presence.

## Data model (both modes)
profiles: id uuid pk, user_id uuid unique (→ auth.users in supabase), full_name text (1-80), company text (≤80), job_title text (≤80), linkedin_url text (must match `^https://([a-z]{2,3}\.)?linkedin\.com/in/[A-Za-z0-9_\-%]+/?$`), avatar_url text null (https only), interests text[] (≤10, each ≤30, lowercase trimmed), industry text null (≤40), looking_for text[] (≤5; allowed: hiring, job_seeking, investing, fundraising, partnerships, mentoring, learning, selling, buying), availability text ('open' | 'busy' | 'away', default 'open'), created_at, updated_at.
presence_sessions: id uuid pk, user_id uuid unique, network_id text, room_id text null, last_seen timestamptz, expires_at timestamptz, is_visible boolean default true.
encounters: id uuid pk, user_id, encountered_user_id, first_seen, last_seen, unique(user_id, encountered_user_id).

## Endpoints (JSON; errors `{error: "code", message}` with 400/401/403/404/422)
- `GET  /api/health` → `{ok:true, mode:"supabase"|"memory"}`
- `GET  /api/profile` → `{profile|null}`
- `POST /api/profile` body profile fields (no user_id) → upsert own → `{profile}`
- `DELETE /api/profile` → deletes own profile, presence, encounters → `{ok:true}`
- `POST /api/presence` body `{room_id?: string|null, is_visible?: boolean}` → upserts own session (requires profile, else 422 `profile_required`), computes network_id from request, sets last_seen=now, expires_at=now+TTL. Then records encounters (both directions) with every other visible, non-expired user in same scope **only if caller is visible**. Returns `{session:{scope_type:"room"|"network", room_id, is_visible, expires_at}, active_count}` (never returns network_id).
- `DELETE /api/presence` → removes own session (leave room / go offline) → `{ok:true}`
- `GET /api/discover` → caller must have non-expired session; if caller not visible returns `{participants:[], hidden:true}`. Else returns visible non-expired others in same scope:
  `{ participants: [{ user_id, full_name, company, job_title, linkedin_url, avatar_url, interests, industry, looking_for, availability, last_seen, is_new, match:{score:0-100, reasons:string[]} }], stats:{active, companies, new_encounters}, scope_type }`
  `is_new` = encounter first_seen within last 10 min. `new_encounters` = count of caller's encounters with first_seen in last 10 min.
- `GET /api/encounters` → `{encounters:[{encountered_user_id, first_seen, last_seen, profile:{full_name, company, job_title, linkedin_url, avatar_url}|null}]}` (own rows only, newest first, limit 100)
- `DELETE /api/encounters` → deletes own encounter rows → `{ok:true}`

CORS: allow origin `chrome-extension://*` and `ALLOWED_ORIGINS` env list; handle OPTIONS. Methods GET,POST,DELETE,OPTIONS; headers Authorization, Content-Type.

## Match score (lib/match.ts, pure, unit-tested)
shared interests: +15 each (max 45); same industry: +20; complementary looking_for pairs (hiring↔job_seeking, investing↔fundraising, selling↔buying, mentoring↔learning, partnerships↔partnerships): +25 (once); same company: +10. Clamp 0-100. Reasons in Spanish, e.g. "2 intereses en común: ai, saas", "Misma industria: fintech", "Ella/él busca inversión — tú inviertes" → use neutral: "Complementario: inversión ↔ fundraising", "Misma empresa".

## Supabase realtime (optional enhancement)
Migration adds `presence_sessions` to `supabase_realtime` publication. Extension popup, when `realtime` creds present, subscribes via supabase-js to `postgres_changes` on `presence_sessions` (any event) using the user's access_token (`realtime.setAuth`); on any event → refetch `/api/discover` (debounced 500ms). RLS lets an authenticated user SELECT presence rows only in its own scope (security definer helper). Fallback: popup polls discover every 10s; background SW refreshes on alarm.

## RLS (supabase mode)
RLS enabled on all 3 tables. profiles: owner select/insert/update/delete; plus select for profiles of users who are visible and non-expired in same scope as auth.uid() (via `security definer` fn `orbit_same_scope(other uuid) returns boolean`). presence_sessions: owner all; select others via same fn. encounters: owner select/delete only. Backend uses service role but still enforces checks in code.

## Extension
- Permissions: `"storage", "alarms"` only. `host_permissions`: `["http://localhost:3000/*", "https://*.vercel.app/*"]` (API base configurable in options; default `http://localhost:3000`). No tabs/history/cookies/scripting/content scripts.
- chrome.storage.local keys: `apiBase`, `auth` ({user_id, access_token, refresh_token, expires_at, realtime}), `settings` ({visible:bool, paused:bool, room_id:string|null}), `lastDiscover` (cached discover response + fetched_at), `seenIds` (for badge).
- Background SW: on install → open options page if no profile. On alarm `orbit-heartbeat` (0.5 min): if not paused and has profile → POST /api/presence then GET /api/discover, cache, set badge text = active count (blank if 0), notify? (no notifications permission — just badge). On message `{type:"refresh"}` do same immediately and respond with result. On `{type:"leave"}` DELETE presence.
- Popup 400×560 dark: header (Orbit logo mark + wordmark, connection status dot: Live/Polling/Paused/Hidden/Offline, settings gear opens options), radar (animated SVG sweep; dots = participants placed at deterministic angle from hash(user_id) and fixed rings by recency bucket only — label in UI: "Representación conceptual, no indica distancia"), 3 stat tiles (Activos, Empresas, Nuevos), scope chip (Sala ABC123 / Red compartida) + join room input, list of profile cards (avatar/initials, name, title · company, interest chips, availability badge, match score + reason, LinkedIn button → chrome.tabs.create is NOT allowed without tabs permission? → use `window.open(url, "_blank")` from popup, which works without tabs permission). Privacy footer/sheet: visibility switch, pause discovery switch, clear history, leave room.
- Options page: profile form (all fields, avatar URL optional, interests as comma chips, industry, looking_for toggles, availability), API base URL, delete my data.
- Font: Inter via bundled @fontsource/inter (no remote font CDN). Colors: bg #0A0A0B, surface #111113, border #1F1F23, text #EDEDEF, muted #8A8F98, accent #5E6AD2 (Linear indigo), success #4CC38A. Subtle 150-200ms transitions. No heavy gradients.
- Icons: generate PNG 16/32/48/128 (orbit ring mark) via a small node script using no external deps (write PNG with zlib) or ship SVG→PNG precomputed.
