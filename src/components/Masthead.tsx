import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

function Mark() {
  // Three book spines leaning on a shelf line.
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true" focusable="false">
      <rect x="4" y="5" width="4" height="16" rx="0.6" fill="currentColor" />
      <rect x="9.5" y="3" width="4" height="18" rx="0.6" fill="var(--accent)" />
      <rect x="15" y="7" width="4" height="14" rx="0.6" fill="currentColor" transform="rotate(10 17 21)" />
      <rect x="2" y="21.5" width="22" height="1.4" fill="currentColor" />
    </svg>
  );
}

const roundBtn =
  "inline-flex h-9 w-9 items-center justify-center rounded-full border border-rule-strong " +
  "text-ink transition-colors hover:bg-panel";

export function Masthead() {
  return (
    <header className="border-b hairline">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="flex items-center gap-2.5 rounded-md">
          <Mark />
          <span className="font-display text-[1.45rem] leading-none tracking-tight">Reading Room</span>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/?filters=open#library" className={roundBtn} aria-label="Filter the library" title="Filter">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M2 4h12M4.5 8h7M7 12h2" strokeLinecap="round" />
            </svg>
          </Link>
          <Link href="/me" className={roundBtn} aria-label="Your account and progress" title="Account">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
              <circle cx="8" cy="5.5" r="2.6" />
              <path d="M2.8 14c.6-2.6 2.7-4 5.2-4s4.6 1.4 5.2 4" strokeLinecap="round" />
            </svg>
          </Link>
        </nav>
      </div>
    </header>
  );
}
