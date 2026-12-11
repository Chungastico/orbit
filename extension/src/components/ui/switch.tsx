import { cn } from "@/lib/utils";
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn("relative h-5 w-9 shrink-0 rounded-full border border-border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:opacity-50", checked ? "bg-accent" : "bg-surface2")}>
      <span className={cn("absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white transition-all duration-200", checked ? "left-[18px]" : "left-0.5")} />
    </button>
  );
}
