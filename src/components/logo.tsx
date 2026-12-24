export function Logo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" role="img" aria-label="Finance AI">
      <rect width="64" height="64" rx="16" fill="#0f766e" />
      <path
        d="M16 40c8-16 24-16 32 0"
        fill="none"
        stroke="#ccfbf1"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="24" r="6" fill="#f0fdfa" />
      <path d="M20 46h24" stroke="#99f6e4" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
