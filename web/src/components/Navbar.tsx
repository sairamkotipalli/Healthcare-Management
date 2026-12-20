'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { clearAllDrafts } from '@/lib/draft';
import { api } from '@/lib/api';
import { toDate, titleCase } from '@/lib/format';
import { homePage, ownPhoto, signOut, useUser } from '@/lib/session';
import { useStore } from '@/lib/store';
import type { Message, Profile, Role } from '@/lib/types';
import { appointmentsChanged, useData } from '@/lib/useData';
import { Avatar } from './Avatar';
import { Brand } from './Brand';

/** Line icons of the phone tab bar, as SVG paths on a 24 x 24 grid. */
const ICONS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  calendar: 'M4 6h16v14H4zM4 10.5h16M8 3.5V8M16 3.5V8',
  record: 'M6 3.5h8l4 4v13H6zM9.5 12h5M9.5 16h5',
};

const LINKS: Record<Role, { label: string; href: string; icon: keyof typeof ICONS }[]> = {
  PATIENT: [
    { label: 'Dashboard', href: '/patient/dashboard', icon: 'home' },
    { label: 'Appointments', href: '/patient/appointments', icon: 'calendar' },
    { label: 'Medical records', href: '/patient/medical-records', icon: 'record' },
  ],
  DOCTOR: [
    { label: 'Dashboard', href: '/doctor/dashboard', icon: 'home' },
    { label: 'Appointments', href: '/doctor/appointments', icon: 'calendar' },
  ],
  RECEPTIONIST: [
    { label: 'Dashboard', href: '/receptionist/dashboard', icon: 'home' },
    { label: 'Appointments', href: '/receptionist/appointments', icon: 'calendar' },
  ],
  ADMIN: [
    { label: 'Overview', href: '/admin/dashboard', icon: 'home' },
    { label: 'Appointment report', href: '/admin/appointments', icon: 'calendar' },
  ],
};

function ago(time: string): string {
  const minutes = Math.floor((Date.now() - toDate(time).getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  return minutes < 1440 ? `${Math.floor(minutes / 60)}h ago` : `${Math.floor(minutes / 1440)}d ago`;
}

/** Top bar: links for the signed-in role, notifications and the account menu. Visitors see sign in and register. */
export function Navbar() {
  const user = useUser();
  const path = usePathname();
  if (!user) {
    return (
      <nav className="navbar" aria-label="Main">
        <Brand />
        <div className="nav-right">
          {user === null && <Link className="btn btn-outline" href="/login">Sign in</Link>}
          {user === null && <Link className="btn btn-primary register" href="/register">Register</Link>}
        </div>
      </nav>
    );
  }
  return (
    <nav className="navbar" aria-label="Main">
      <Brand href={homePage(user.role)} />
      {/* Beside the logo on wide screens, a tab bar at the bottom on phones */}
      <div className="nav-links">
        {LINKS[user.role].map(link => {
          const here = path.startsWith(link.href);
          return (
            <Link key={link.href} href={link.href} className={`nav-link ${here ? 'active' : ''}`} aria-current={here ? 'page' : undefined}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                <path d={ICONS[link.icon]} />
              </svg>
              {link.label}
            </Link>
          );
        })}
      </div>
      <AccountArea username={user.username} role={user.role} />
    </nav>
  );
}

function AccountArea({ username, role }: { username: string; role: Role }) {
  const router = useRouter();
  const path = usePathname();
  const photo = useStore(ownPhoto, null);
  const [open, setOpen] = useState<'messages' | 'account' | null>(null);
  const area = useRef<HTMLDivElement>(null);

  const { data: profile } = useData<Profile>('/profiles/my-profile', { quiet: true, every: 3_600_000 });
  useEffect(() => { if (profile) ownPhoto.set(profile.profileImageUrl ?? null); }, [profile]);

  const { data: messages = [], reload } = useData<Message[]>('/notifications', { quiet: true, every: 30_000 });
  const unread = messages.filter(m => !m.isRead).length;

  // A new message means an appointment changed, so the open page loads its list again
  const newest = messages[0]?.id;
  const seen = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (seen.current !== undefined && newest !== undefined && newest > seen.current) appointmentsChanged();
    if (newest !== undefined) seen.current = newest;
  }, [newest]);

  // Going to another page, a click elsewhere or Escape closes an open menu
  useEffect(() => setOpen(null), [path]);
  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => { if (!area.current?.contains(event.target as Node)) setOpen(null); };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(null); };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); };
  }, [open]);

  /** Notifications are about appointments, so opening one goes to that list. */
  function openMessage(message: Message) {
    if (!message.isRead) api(`/notifications/${message.id}/read`, { method: 'PUT', body: {}, quiet: true }).then(reload, () => {});
    setOpen(null);
    router.push(LINKS[role][1].href);
  }

  function markAllRead() {
    setOpen(null);
    api('/notifications/mark-all-read', { method: 'PUT', body: {} }).then(reload, () => {});
  }

  return (
    <div className="nav-right" ref={area}>
      <div className="popup-anchor">
        <button type="button" className="icon-btn" aria-label={`Notifications, ${unread} unread`} aria-expanded={open === 'messages'}
          onClick={() => setOpen(open === 'messages' ? null : 'messages')}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
          </svg>
          {unread > 0 && <span className="count">{unread > 9 ? '9+' : unread}</span>}
        </button>
        {open === 'messages' && (
          <div className="popup notifications">
            <div className="popup-header">
              <h2>Notifications</h2>
              {unread > 0 && <button type="button" className="btn btn-link" onClick={markAllRead}>Mark all read</button>}
            </div>
            {!messages.length && <p className="empty-state">No notifications yet.</p>}
            {messages.map(m => (
              <button key={m.id} type="button" className={`notification ${m.isRead ? '' : 'unread'}`} onClick={() => openMessage(m)}>
                {m.message}<span className="muted">{ago(m.timestamp)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="popup-anchor">
        <button type="button" className="account" aria-label="Account menu" aria-expanded={open === 'account'}
          onClick={() => setOpen(open === 'account' ? null : 'account')}>
          <span className="account-name">{username}<span className="muted">{titleCase(role)}</span></span>
          <Avatar name={username} photo={photo} />
        </button>
        {open === 'account' && (
          <div className="popup account-menu">
            <button type="button" onClick={() => { setOpen(null); router.push('/profile'); }}>Profile</button>
            <button type="button" onClick={() => { clearAllDrafts(); signOut(true); }}>Sign out</button>
          </div>
        )}
      </div>
    </div>
  );
}
