import Link from 'next/link';
import type { ReactNode } from 'react';

/** One figure in a summary strip. With an address, the whole tile opens the list behind the figure. */
export function CountTile({ label, value, href }: { label: string; value: ReactNode; href?: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{href ? <Link href={href} aria-label={`${label}: ${value}`}>{value}</Link> : value}</dd>
    </div>
  );
}
