/** The mark: an E made of three lines of code, and a slash, as if typed. */
export function Mark({ size = 120, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className ? "ei-mark " + className : "ei-mark"} aria-hidden>
      <g fill="#efebe5">
        <rect x="6" y="13" width="29" height="8.5" rx="4.25" />
        <rect x="6" y="27.75" width="21" height="8.5" rx="4.25" />
        <rect x="6" y="42.5" width="29" height="8.5" rx="4.25" />
      </g>
      <path className="ei-slash" d="M43.5 50.5 55.5 13.5" pathLength={1} stroke="#f0a63a" strokeWidth="8.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}
