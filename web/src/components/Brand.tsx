import Link from 'next/link';

/** Logo and name, linking to the start page. The same cross is in app/icon.svg. */
export function Brand({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="brand">
      <svg width="28" height="28" viewBox="0 0 26 26" aria-hidden="true">
        <rect width="26" height="26" rx="6" fill="currentColor" />
        <path d="M13 6.5v13M6.5 13h13" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      HealthCare
    </Link>
  );
}
