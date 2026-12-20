import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { cached, remember } from './cache';

const CHANGED = 'appointments-changed';

/** Call after changing an appointment, or when a notification says one changed: lists and the bell load again. */
export const appointmentsChanged = () => { window.dispatchEvent(new Event(CHANGED)); };

/**
 * Loads data for a page and keeps it fresh: every minute while the tab is visible, when the person comes
 * back to the tab, and when appointmentsChanged() is called. Shows the last known answer first.
 * Pass null to load nothing.
 */
export function useData<T>(path: string | null, { quiet = false, every = 60_000 } = {}) {
  const [data, setData] = useState<T | undefined>(() => (path ? cached<T>(path) : undefined));
  const [loading, setLoading] = useState(path !== null);
  const latest = useRef(0);      // only the newest request may write its answer

  const load = useCallback(async (inBackground: boolean) => {
    if (!path) return;
    const mine = ++latest.current;
    if (!inBackground) setLoading(true);
    try {
      const answer = await api<T>(path, { quiet: inBackground || quiet });
      remember(path, answer);
      if (mine === latest.current) setData(answer);
    } catch {
      // api() has already told the person; what is on the screen stays
    } finally {
      if (mine === latest.current) setLoading(false);
    }
  }, [path, quiet]);

  useEffect(() => {
    load(false);
    const refresh = () => { if (!document.hidden) load(true); };
    const timer = setInterval(refresh, every);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener(CHANGED, refresh);
    return () => {
      latest.current++;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener(CHANGED, refresh);
    };
  }, [load, every]);

  return { data, loading, reload: useCallback(() => load(false), [load]), setData };
}
