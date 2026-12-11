import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const v = cva("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium leading-[14px]", {
  variants: { variant: {
    default: "bg-surface2 text-muted border border-border",
    accent: "bg-accent/15 text-[#9BA4F0] border border-accent/30",
    success: "bg-success/10 text-success border border-success/25",
    warning: "bg-warning/10 text-warning border border-warning/25",
    muted: "bg-white/5 text-muted border border-border",
  } }, defaultVariants: { variant: "default" },
});
export function Badge({ className, variant, ...p }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof v>) {
  return <span className={cn(v({ variant }), className)} {...p} />;
}
