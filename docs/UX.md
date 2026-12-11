# Orbit UX Research

Scope: 400×560 dark popup (Chrome MV3). Reference aesthetic: Linear, Vercel, Raycast.
Source caveat: Linear, Vercel and Raycast publish no official token specs in our search results. Values below come from third-party reconstructions and are marked as such. Verify against the brands' own sites before shipping.

## 1. Design tokens

### Verdict on the existing palette
The project palette (bg `#0A0A0B`, surface `#111113`, border `#1F1F23`, text `#EDEDEF`, muted `#8A8F98`, accent `#5E6AD2`, success `#4CC38A`) is consistent with the references. Keep it. Suggested refinements:

| Token | Keep / change | Value | Reason |
|---|---|---|---|
| bg | keep | `#0A0A0B` | Near-black, neutral. Linear-style canvases are reported around `#08090A`; the difference is imperceptible. |
| surface | keep | `#111113` | Cards and popup panels. |
| surface-2 (new) | add | `#18181B` | Elevated items (hover, selected card, sheet). Reported references use `#191A1B` and `#0F1011` panels; this sits between them. |
| border | keep | `#1F1F23` | Hairline 1px. |
| border-strong (new) | add | `rgba(255,255,255,0.10)` | Focus rings and inputs. Reported Raycast borders are white at 6–10% opacity. |
| text | keep | `#EDEDEF` | Primary. Linear uses `#F7F8F8` for "ink"; optional. |
| muted | keep | `#8A8F98` | Secondary. Check contrast on surface-2 (see QA). |
| accent | keep | `#5E6AD2` | Primary buttons, active chips. |
| accent-hover (new) | add | `#828FFF` | Reported Linear hover. Use for hover/links only; keep text-on-accent `#FFFFFF`. |
| success | keep | `#4CC38A` | "Live" dot and positive states only. |
| warning / error (new) | add | `#E5B044` / `#F06A6A` | Needed for "Offline" and API errors. Keep both desaturated. |

Do not add gradients. The radar is the only place for a glow, and it should be a single low-opacity accent.

### Radius
- 6px: buttons, inputs, icon buttons.
- 8px: profile cards, stat tiles.
- 12px: privacy sheet, popup container inner panels.
- 9999px: chips, availability badges, status dot.

### Spacing (4px base)
`4, 8, 12, 16, 20, 24, 32`. Popup padding 16px horizontal; gap between cards 8px; gap between sections 16px.

### Type scale (Inter, `ss03` enabled if available)
| Role | Size / line-height | Weight |
|---|---|---|
| Wordmark | 14 / 20 | 600 |
| Section label (uppercase, tracked +0.04em) | 11 / 16 | 500 |
| Stat number | 20 / 24 | 600, tabular-nums |
| Card name | 14 / 20 | 600 |
| Card meta (title · company) | 12 / 16 | 400, muted |
| Body / buttons | 13 / 18 | 500 |
| Caption / chips | 11 / 14 | 500 |

Nothing below 11px. Letter-spacing 0 on body; slight positive tracking only on small caps labels.

### Motion
Values below are suggestions. No source in our search gave durations or easing curves.
- Hover / focus color: 150ms, `ease-out`.
- Popover, sheet, switch thumb: 200ms, `cubic-bezier(0.16, 1, 0.3, 1)`.
- Card enter (list refresh): 180ms fade plus 4px translateY, staggered 30ms, max 5 items.
- Radar sweep: 4s linear infinite; respect `prefers-reduced-motion` by freezing the sweep and keeping dots static.
- Never animate layout width/height of the popup itself.

## 2. Information hierarchy

Top to bottom, one scroll container:
1. Header (48px): mark + "Orbit", status dot with text (Live / Polling / Paused / Hidden / Offline), gear icon.
2. Radar (≈180px tall): decorative and conceptual. Caption below it.
3. Stat row: three tiles, Activos / Empresas / Nuevos. Numbers are the only large type in the popup.
4. Scope bar: chip "Sala ABC123" or "Red compartida", plus a room-code input collapsed behind a "Unirse" button.
5. People list: cards ordered by match score, then recency.
6. Privacy sheet: opened from a footer button, not inline. Contains visibility switch, pause switch, clear history, leave room.

Card anatomy: avatar/initials (32px), name, "cargo · empresa", up to 3 interest chips, availability badge, match score with one reason line, LinkedIn button (secondary, icon + "LinkedIn"). The whole card is not clickable; only the LinkedIn button opens a link. Reason: prevents accidental navigation.

Privacy controls are always one click away. The status dot and the footer button should never be behind scrolling.

## 3. States (Spanish microcopy)

| State | Trigger | Title | Body | Primary action |
|---|---|---|---|---|
| Needs profile | No profile saved | "Completa tu perfil" | "Necesitamos tu nombre y LinkedIn para que otros te vean." | "Crear perfil" (opens options) |
| Loading | First fetch | "Buscando personas…" | skeleton cards, 3 rows | none |
| Searching, empty | Connected, no peers | "Aún no hay nadie aquí" | "Compartiendo tu presencia con la sala." | "Cambiar de sala" |
| Hidden | `is_visible=false` | "Estás oculto" | "Nadie puede verte. Tú tampoco ves a otros." | "Volver a ser visible" |
| Paused | `paused=true` | "Descubrimiento en pausa" | "No enviamos ni recibimos presencia." | "Reanudar" |
| Offline | Network fails, cache exists | "Sin conexión" | "Mostrando la última lista de hace 2 min." | "Reintentar" |
| Error | API 4xx/5xx | "No pudimos actualizar" | "Vuelve a intentarlo en unos segundos." | "Reintentar" |

Rules: show cached `lastDiscover` immediately, refresh in background. Popups reopen fresh, so read state from `chrome.storage.local`, not memory. Error copy must never include raw codes like `profile_required`; map them to the table above.

## 4. Privacy and consent patterns

Recommended flow:
- Opt-in is an explicit action on the first join, separate from the terms: "Eres visible solo mientras Orbit esté abierto y estés en la sala." Consent text names the purpose (Foursquare guidance: alerts should state the purposes for which data is used, and consent should not sit inside terms).
- Visible state is always shown in the header dot and the sheet switch. Hidden and paused states use distinct copy, not only color.
- One-tap hide: the header status dot opens a quick menu with "Ocultarme" and "Pausar" in one click.
- Leave room is reversible from the same sheet; clearing history asks for a confirm.
- Data deletion: a "Borrar mis datos" action in options deletes profile, presence and encounters (matches the `DELETE /api/profile` contract). Say what is deleted and that it cannot be undone.
- Apple's Nearby Interaction guidance (HIG) says proximity must not be the sole way to complete a task, and that permission should coincide with clear user intent. Orbit's list-based discovery already satisfies the first point; keep the radar as optional visual context.
- Google's Nearby guidelines recommend requiring an explicit user action before activating proximity features. Orbit's join-room action is that action.

Sources:
- Apple HIG, Nearby interactions: https://developer.apple.com/design/human-interface-guidelines/nearby-interactions.md
- Google, Nearby developer guidelines: https://developers.google.com/nearby/developer-guidelines
- Foursquare, consumer privacy and location data (consent guidance): https://foursquare.com/article/consumer-privacy-and-location-data-a-q-and-a-with-our-chief-legal-officer/

## 5. Ethical radar

Goal: show that people are present without implying how far away they are, or where.

- Position is a hash of `user_id` (already in the contract), not a measurement. Say so in the caption.
- Rings encode recency bucket only (last 30s / 60s / 90s), never distance. Caption: "Representación conceptual, no indica distancia."
- No labels with names on the radar. Names live in the list. Dots show initials at most, on hover.
- Dot count capped (e.g. 12) and aggregated beyond that, to avoid implying density in a room.
- Do not show the user's own position as a point. Show a center mark only.
- Apple Maps uses a shaded area rather than a precise pin for approximate location, and removed nonessential precise-location UI. Apply the same idea: coarse, visibly approximate, never a pin.
- Keep the radar decorative: all key information must also exist in the list and the stats.

## 6. QA checklist (10 items)

1. Every color pair in the token table meets WCAG AA (4.5:1 body, 3:1 large/UI), including muted on surface-2.
2. Popup renders at exactly 400×560 with no horizontal scroll at 100% and 125% zoom.
3. All seven states in section 3 are reachable and show the specified copy (no raw error codes).
4. Hidden and paused are distinguishable without color (text and icon).
5. Radar caption "Representación conceptual, no indica distancia" is visible whenever the radar is.
6. Radar positions are stable across opens for the same `user_id` and do not encode distance.
7. Opening the popup shows cached data within 100ms; no blank list on reopen.
8. Keyboard: Tab order covers header, stats, scope, cards, footer; visible focus ring on every control; Esc closes the sheet.
9. `prefers-reduced-motion` freezes the radar sweep and disables card stagger.
10. Deleting data and leaving a room are confirmed and remove local cache (`lastDiscover`, `seenIds`) in the same action.
