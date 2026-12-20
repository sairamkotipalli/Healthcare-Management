'use client';
import { running } from '@/lib/api';
import { useStore } from '@/lib/store';
import { dismiss, toasts, type Toast } from '@/lib/toast';

const none: Toast[] = [];

/** Progress line and short messages. One copy for the whole site, in the root layout. */
export function Feedback() {
  const messages = useStore(toasts, none);
  const busy = useStore(running, 0) > 0;
  return (
    <>
      {busy && <div className="progress" role="progressbar" aria-label="Loading" />}
      <div className="toasts" role="status" aria-live="polite">
        {messages.map(m => (
          <div key={m.id} className={`toast toast-${m.type}`}>
            <span>{m.message}</span>
            <button type="button" aria-label="Dismiss" onClick={() => dismiss(m.id)}>&times;</button>
          </div>
        ))}
      </div>
    </>
  );
}
