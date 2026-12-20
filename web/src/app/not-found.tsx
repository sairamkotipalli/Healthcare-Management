'use client';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { homePage, useUser } from '@/lib/session';

/** For addresses that do not exist. */
export default function NotFound() {
  const user = useUser();
  return (
    <>
      <title>Page not found | HealthCare</title>
      <Navbar />
      <main className="page-content">
        <div className="card empty-state">
          <h1>This page does not exist</h1>
          <p>The address may have a typing mistake, or the page has moved.</p>
          <Link className="btn btn-primary" href={homePage(user?.role)}>{user ? 'Go to my dashboard' : 'Go to the home page'}</Link>
        </div>
      </main>
    </>
  );
}
