import { currentUser } from './session';

/**
 * Text of an unfinished medical record. Kept in sessionStorage: only this tab can read it and it goes away
 * when the tab closes. The user number in the name keeps it from the next person who signs in here.
 */
const name = (visit: string) => `draft-${currentUser()?.userId}-${visit}`;

export function saveDraft(visit: string, draft: object): void {
  // After the sign-in has ended there is no user number to file it under; the last save is already there
  if (!currentUser()) return;
  try { sessionStorage.setItem(name(visit), JSON.stringify(draft)); } catch { /* storage is full or blocked */ }
}

export function readDraft<T>(visit: string): T | null {
  try { return JSON.parse(sessionStorage.getItem(name(visit)) || 'null') as T | null; } catch { return null; }
}

export const clearDraft = (visit: string) => sessionStorage.removeItem(name(visit));

/** Signing out on purpose leaves nothing behind. */
export function clearAllDrafts(): void {
  Object.keys(sessionStorage).filter(key => key.startsWith('draft-')).forEach(key => sessionStorage.removeItem(key));
}
