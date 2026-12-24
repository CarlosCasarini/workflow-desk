/** A "W" whose last stroke is a check mark. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 38 38" aria-hidden="true" className={className}>
      <rect width="38" height="38" rx="9" className="fill-primary" />
      <path
        d="M7 14l6 13 6-11 5 11 8-18"
        fill="none"
        className="stroke-primary-foreground"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
