import { useState } from "react";
import type { Participant } from "@/lib/types";
import { hash } from "@/lib/utils";

const C = 90, RINGS = [28, 54, 80];
const MAX_DOTS = 12;

function ringFor(p: Participant) {
  const age = (Date.now() - new Date(p.last_seen).getTime()) / 1000;
  return age < 30 ? 0 : age < 60 ? 1 : 2;
}

export function Radar({ participants, searching }: { participants: Participant[]; searching: boolean }) {
  const [hover, setHover] = useState<string | null>(null);
  const shown = participants.slice(0, MAX_DOTS);
  const hovered = shown.find((p) => p.user_id === hover);
  return (
    <div className="flex flex-col items-center">
      <svg width="180" height="180" viewBox="0 0 180 180" role="img" aria-label="Radar conceptual de presencia">
        <defs>
          <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#FF5A36" stopOpacity="0" />
            <stop offset="1" stopColor="#FF5A36" stopOpacity="0.28" />
          </linearGradient>
        </defs>
        {RINGS.map((r) => <circle key={r} cx={C} cy={C} r={r} fill="none" stroke="rgba(238,241,246,0.10)" strokeWidth="1" />)}
        <line x1={C} y1={10} x2={C} y2={170} stroke="rgba(238,241,246,0.10)" strokeWidth="1" />
        <line x1={10} y1={C} x2={170} y2={C} stroke="rgba(238,241,246,0.10)" strokeWidth="1" />
        <g className="radar-sweep">
          <path d={`M ${C} ${C} L ${C + 80} ${C} A 80 80 0 0 0 ${C + 80 * Math.cos(-0.9)} ${C + 80 * Math.sin(-0.9)} Z`} fill="url(#sweep)" />
          <line x1={C} y1={C} x2={C + 80} y2={C} stroke="#FF5A36" strokeOpacity="0.6" strokeWidth="1" />
        </g>
        {shown.map((p) => {
          const a = ((hash(p.user_id) % 3600) / 3600) * Math.PI * 2;
          const r = RINGS[ringFor(p)] - 6 + (hash(p.user_id + "r") % 12);
          const x = C + r * Math.cos(a), y = C + r * Math.sin(a);
          return (
            <g key={p.user_id} onMouseEnter={() => setHover(p.user_id)} onMouseLeave={() => setHover(null)} style={{ cursor: "default" }}>
              {p.is_new && <circle cx={x} cy={y} r="8" fill="#FF5A36" opacity="0.25" />}
              <circle cx={x} cy={y} r={hover === p.user_id ? 5 : 4} fill={p.is_new ? "#FF7552" : "#EEF1F6"} style={{ transition: "r 150ms" }}>
                <title>{p.full_name}</title>
              </circle>
              <circle cx={x} cy={y} r="9" fill="transparent" />
            </g>
          );
        })}
        <circle cx={C} cy={C} r="4" fill="#FF5A36" />
        <circle cx={C} cy={C} r="8" fill="none" stroke="#FF5A36" strokeOpacity="0.4" />
      </svg>
      <div className="h-4 text-[11px] text-text">{hovered ? hovered.full_name : participants.length > MAX_DOTS ? `+${participants.length - MAX_DOTS} más en la lista` : ""}</div>
      {searching && participants.length === 0 && <div className="text-[12px] text-muted">Buscando profesionales en tu red/sala…</div>}
      <div className="mt-1 px-6 text-center text-[11px] leading-[14px] text-muted/80">Representación conceptual de presencia — no indica distancia ni ubicación</div>
    </div>
  );
}
