import { Linkedin } from "@/components/LinkedinIcon";
import type { Availability, Participant } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { isSafeLinkedIn, openLinkedIn } from "@/lib/api";

const AV: Record<Availability, { label: string; v: "success" | "warning" | "muted" }> = {
  open: { label: "Disponible", v: "success" }, busy: { label: "Ocupado", v: "warning" }, away: { label: "Ausente", v: "muted" },
};
export function AvailabilityBadge({ a }: { a: Availability }) {
  const x = AV[a] ?? AV.open;
  return <Badge variant={x.v}>{x.label}</Badge>;
}

export function PersonCard({ p, i = 0 }: { p: Participant; i?: number }) {
  const meta = [p.job_title, p.company].filter(Boolean).join(" · ");
  return (
    <Card className="card-in p-3" style={{ animationDelay: `${Math.min(i, 5) * 30}ms` }}>
      <div className="flex items-start gap-2.5">
        <Avatar name={p.full_name} src={p.avatar_url} className="h-9 w-9" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold leading-5">{p.full_name}</span>
            {p.is_new && <Badge variant="accent">Nuevo</Badge>}
          </div>
          <div className="truncate text-xs text-muted">{meta}</div>
        </div>
        <Button variant="secondary" size="icon" aria-label={`Abrir LinkedIn de ${p.full_name}`} title="LinkedIn"
          disabled={!isSafeLinkedIn(p.linkedin_url)} onClick={() => openLinkedIn(p.linkedin_url)}>
          <Linkedin size={14} />
        </Button>
      </div>
      {p.interests.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">{p.interests.slice(0, 4).map((t) => <Badge key={t}>{t}</Badge>)}</div>
      )}
      <div className="mt-2 flex items-center gap-2">
        <AvailabilityBadge a={p.availability} />
        {p.match.score > 0 && (
          <Badge variant="accent" title={p.match.reasons.join(" · ")}>{p.match.score}% match</Badge>
        )}
        {p.match.score > 0 && p.match.reasons[0] && <span className="truncate text-[11px] text-muted">{p.match.reasons[0]}</span>}
      </div>
    </Card>
  );
}
