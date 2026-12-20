import { currentUser, signOut } from './session';
import { createStore } from './store';
import { toast } from './toast';

interface Options {
  method?: 'GET' | 'POST' | 'PUT';
  body?: unknown;
  /** For background refreshes: no progress line and no message when it fails. */
  quiet?: boolean;
}

/** Number of running requests; the progress line shows while it is above zero. */
export const running = createStore(0);

/**
 * Every call to the Java server goes through here: it adds the sign-in token and turns failures into
 * one readable message, so pages only deal with the result.
 */
export async function api<T = unknown>(path: string, { method = 'GET', body, quiet = false }: Options = {}): Promise<T> {
  const token = currentUser()?.token;
  const isFile = body instanceof FormData;
  if (!quiet) running.set(running.get() + 1);

  try {
    const response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(body !== undefined && !isFile && { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : isFile ? body : JSON.stringify(body),
    }).catch(() => null);

    if (response?.ok) {
      const text = await response.text();
      return (text ? JSON.parse(text) : undefined) as T;
    }

    const answer = await response?.json().catch(() => null);
    const status = answer || (response && response.status < 500) ? response!.status : 0;
    const message = explain(status, path, answer?.message);
    if (status === 401 && path !== '/user/login') {
      // A page sends several requests at once; only the first refusal ends the session and says so
      if (token && token === currentUser()?.token) {
        signOut(false);
        toast.error(message);
      }
    } else if (!quiet) {
      toast.error(message);
    }
    throw new Error(message);
  } finally {
    if (!quiet) running.set(running.get() - 1);
  }
}

/** 0 stands for no usable answer: the network or the Java server is down. */
function explain(status: number, path: string, fromServer?: string): string {
  switch (status) {
    case 0: return 'Cannot reach the server. Check your connection and try again.';
    case 400: return fromServer || 'Please check what you entered and try again.';
    case 401: return path === '/user/login' ? 'Invalid username or password.' : 'Your session has ended. Please sign in again.';
    case 403: return 'Your account does not have access to this.';
    case 404: return fromServer || 'That was not found.';
    case 409: return fromServer || 'That is no longer possible. Please refresh and try again.';
    default: return fromServer || 'Something went wrong. Please try again.';
  }
}

/** Address with only the filled-in values, for example /doctor/appointments/filter?startDate=... */
export function withQuery(path: string, values: Record<string, string | number | undefined>): string {
  const filled = Object.entries(values).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]);
  return filled.length ? `${path}?${new URLSearchParams(filled)}` : path;
}
