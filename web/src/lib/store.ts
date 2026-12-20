import { useSyncExternalStore } from 'react';

/** A value outside React that components can follow. Enough for the few things the whole site shares. */
export function createStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach(tell => tell());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

/** onServer is used while the server draws the page, where the real value is not known yet. */
export function useStore<T>(store: ReturnType<typeof createStore<T>>, onServer: T): T {
  return useSyncExternalStore(store.subscribe, store.get, () => onServer);
}
