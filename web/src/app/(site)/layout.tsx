'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, type ReactNode } from 'react';
import { HelpDesk } from '@/components/HelpDesk';
import { Navbar } from '@/components/Navbar';
import { Skeleton } from '@/components/Skeleton';
import { pageOpened } from '@/lib/visited';
import { homePage, signInAddress, useUser } from '@/lib/session';

/**
 * Frame of every page that needs an account. It only decides what the browser shows:
 * the server checks the account again on every request.
 */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Frame><Skeleton rows={6} /></Frame>}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}

const ROLE_AREAS = ['patient', 'doctor', 'receptionist', 'admin'];

function Guard({ children }: { children: ReactNode }) {
  const user = useUser();
  const router = useRouter();
  const path = usePathname();
  const query = useSearchParams().toString();
  const area = path.split('/')[1];
  const allowed = !!user && (!ROLE_AREAS.includes(area) || area === user.role.toLowerCase());

  useEffect(() => pageOpened(path), [path]);
  useEffect(() => {
    if (user === null) router.replace(signInAddress(query ? `${path}?${query}` : path));
    else if (user && !allowed) router.replace(homePage(user.role));     // a page of another role
  }, [user, allowed, path, query, router]);

  if (!user || !allowed) return <Frame><div className="card"><Skeleton rows={6} /></div></Frame>;
  // The key starts everything afresh when another person signs in
  return (
    <div key={user.userId}>
      <Frame>{children}</Frame>
      <HelpDesk user={user} />
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return <><Navbar /><main className="page-content">{children}</main></>;
}
