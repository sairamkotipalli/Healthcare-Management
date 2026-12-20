'use client';
import Link from 'next/link';
import { homePage, useUser } from '@/lib/session';

const PORTALS = [
  { role: 'PATIENT', name: 'Patient', text: 'Book visits and see your records' },
  { role: 'DOCTOR', name: 'Doctor', text: 'See your schedule and write prescriptions' },
  { role: 'RECEPTIONIST', name: 'Reception', text: 'Book and move appointments, take payments' },
  { role: 'ADMIN', name: 'Administrator', text: 'Revenue and appointment reports' },
];

/** Main buttons of the home page. Someone already signed in gets one way to their dashboard. */
export function HomeActions() {
  const user = useUser();
  return (
    <div className="actions">
      {user
        ? <Link className="btn btn-primary" href={homePage(user.role)}>Go to my dashboard</Link>
        : <><Link className="btn btn-primary" href="/register">Create a patient account</Link><Link className="btn btn-outline" href="/login">Sign in</Link></>}
    </div>
  );
}

export function Portals() {
  if (useUser()) return null;
  return (
    <nav className="wrap portals" aria-labelledby="portals-title">
      <h2 id="portals-title">Sign in as</h2>
      {PORTALS.map(p => <Link key={p.role} href={`/login?role=${p.role}`}><strong>{p.name}</strong><span>{p.text}</span></Link>)}
    </nav>
  );
}
