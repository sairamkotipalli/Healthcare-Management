import { clearCache } from './cache';
import { createStore, useStore } from './store';
import type { Role, User } from './types';

/**
 * Who is signed in. Kept in localStorage, so a reload or a second tab stays signed in.
 * The role here only decides what to show; the server checks the account on every request.
 * undefined means "not known yet": the server draws pages without access to localStorage.
 */
const session = createStore<User | null | undefined>(typeof window === 'undefined' ? undefined : readStored());

/** Own profile picture, shown in the navigation bar and changed on the profile page. */
export const ownPhoto = createStore<string | null>(null);

/** True after pressing "Sign out": the next sign-in then starts at the dashboard, not at the page left behind. */
let leftOnPurpose = false;

function readStored(): User | null {
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null') as User | null;
    const token = localStorage.getItem('token');
    return user && token ? { ...user, token } : null;
  } catch {
    return null;
  }
}

function change(user: User | null): void {
  // One person's data must never show up for the next
  if (user?.userId !== session.get()?.userId) {
    clearCache();
    ownPhoto.set(null);
  }
  session.set(user);
}

// All tabs share one sign-in, so follow when another tab signs in as someone else or out
if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === null || event.key === 'user') change(readStored());
  });
}

export const currentUser = () => session.get();
export const useUser = () => useStore(session, undefined);

export function signIn(user: User): void {
  localStorage.setItem('token', user.token);
  localStorage.setItem('user', JSON.stringify(user));
  leftOnPurpose = false;
  change(user);
}

export function signOut(onPurpose: boolean): void {
  leftOnPurpose = onPurpose;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  change(null);
}

/** Address of the sign-in page. Remembers the present page, unless the person chose to leave. */
export function signInAddress(page: string): string {
  return leftOnPurpose ? '/login' : `/login?returnUrl=${encodeURIComponent(page)}`;
}

/** Where a role starts. Visitors start on the public home page. */
export function homePage(role?: Role | null): string {
  return role ? `/${role.toLowerCase()}/dashboard` : '/';
}

/** Only pages of this site: an address like //example.com would lead people away after signing in. */
export function safePage(address: string | null): string | null {
  return address && /^\/(?![/\\])/.test(address) ? address : null;
}
