/** Answers already loaded, so going back to a page shows it at once while it refreshes. Emptied at sign-out. */
const cache = new Map<string, unknown>();

export const cached = <T>(key: string) => cache.get(key) as T | undefined;
export const remember = (key: string, value: unknown) => { cache.set(key, value); };
export const clearCache = () => cache.clear();
