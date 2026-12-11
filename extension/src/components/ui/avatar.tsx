import { useState } from "react";
import { cn, initials } from "@/lib/utils";
export function Avatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  const [bad, setBad] = useState(false);
  return (
    <div className={cn("h-8 w-8 shrink-0 overflow-hidden rounded-full border border-border bg-surface2 flex items-center justify-center text-[11px] font-semibold text-muted", className)}>
      {src && !bad ? <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setBad(true)} className="h-full w-full object-cover" /> : initials(name)}
    </div>
  );
}
