import Link from "next/link";
export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="MediBridge AI home"
      className="inline-flex items-center gap-2.5 whitespace-nowrap text-[21px] font-bold tracking-[-.055em]"
    >
      <svg aria-hidden="true" width="36" height="36" viewBox="0 0 40 40">
        <rect width="40" height="40" rx="12" fill="#006e63" />
        <path
          d="M6 20h7l4-9 6 18 4-9h7"
          fill="none"
          stroke="white"
          style={{ strokeWidth: 3.3 }}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <span>
          MediBridge <span className="text-brand">AI</span>
        </span>
      )}
    </Link>
  );
}
