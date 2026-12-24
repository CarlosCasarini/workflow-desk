type LogoProps = { className?: string; inverted?: boolean };

/** A "W" whose last stroke is a check mark. `inverted` is for blue backgrounds. */
export function Logo({ className, inverted = false }: LogoProps) {
  const [tile, stroke] = inverted ? ["#ffffff", "#1240e0"] : ["#1240e0", "#ffffff"];
  return (
    <svg viewBox="0 0 38 38" aria-hidden="true" className={className}>
      <rect width="38" height="38" rx="9" fill={tile} />
      <path
        d="M7 14l6 13 6-11 5 11 8-18"
        fill="none"
        stroke={stroke}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
