import { createStore } from './store';

export interface Toast { id: number; type: 'success' | 'error'; message: string; }

/** Short messages in the corner of the screen. The Toasts component shows them. */
export const toasts = createStore<Toast[]>([]);
let counter = 0;

export const dismiss = (id: number) => toasts.set(toasts.get().filter(t => t.id !== id));

function show(type: Toast['type'], message: string): void {
  // One page can make several requests that fail for the same reason: say it once
  if (toasts.get().some(t => t.type === type && t.message === message)) return;
  const id = ++counter;
  toasts.set([...toasts.get(), { id, type, message }]);
  setTimeout(() => dismiss(id), 7000);
}

export const toast = {
  success: (message: string) => show('success', message),
  error: (message: string) => show('error', message),
};
