/** A graduation cap with a compass needle, the same as in the app. */
export function Logo({ className, needle = 'var(--color-page)' }: { className?: string; needle?: string }) {
  return (
    <svg viewBox="0 0 198 155" className={className} aria-hidden="true">
      <path d="M99 0 198 56 99 112 0 56Z" fill="currentColor" />
      <path d="M61 96 98.5 117.5 143 92V132Q96 174 61 140Z" fill="currentColor" />
      <path d="M69 32H73L95.5 43.5 103 52 94 60 88 56.5Z" fill={needle} />
      <circle cx="99" cy="56" r="7" fill={needle} />
    </svg>
  );
}
