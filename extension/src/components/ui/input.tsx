import * as React from "react";
import { cn } from "@/lib/utils";
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn("h-8 w-full rounded-md border border-white/10 bg-surface px-2.5 text-[13px] text-text placeholder:text-muted/70 transition-colors duration-150 focus-visible:border-accent focus-visible:outline-none", className)} {...p} />
));
Input.displayName = "Input";
