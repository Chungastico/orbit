export function LogoMark({ size = 22, ring = "#EEF1F6" }: { size?: number; ring?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx="11.5" cy="12.5" r="7.6" fill="none" stroke={ring} strokeWidth="3.2" />
      <circle cx="16.9" cy="7.1" r="2.6" fill="#FF5A36" />
    </svg>
  );
}

export function Logo({ size = 22, wordmark = true }: { size?: number; wordmark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <LogoMark size={size} />
      {wordmark && <span className="font-display text-[17px] font-semibold leading-none tracking-tight text-text">orbit</span>}
    </span>
  );
}
