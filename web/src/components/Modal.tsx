'use client';
import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** A short question: no close button, and a click beside it means "no". A form stays, so typing is not lost. */
  question?: boolean;
}

/** Dialog above the page. Escape closes it, Tab stays inside, and the focus goes back where it was. */
export function Modal({ title, onClose, children, question = false }: Props) {
  const card = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    card.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current();
      if (event.key !== 'Tab' || !card.current) return;
      const stops = [...card.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, textarea, a[href]')];
      const first = stops[0], last = stops[stops.length - 1];
      const inside = card.current.contains(document.activeElement) && document.activeElement !== card.current;
      if (event.shiftKey ? !inside || document.activeElement === first : !inside && first || document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      before?.focus();
    };
  }, []);

  return (
    <div className="modal-overlay" onClick={question ? onClose : undefined}>
      <div ref={card} className="modal-card" role={question ? 'alertdialog' : 'dialog'} aria-modal="true" aria-label={title}
        tabIndex={-1} style={{ outline: 'none' }} onClick={event => event.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          {!question && <button type="button" className="close-btn" aria-label="Close" onClick={onClose}>&times;</button>}
        </div>
        {children}
      </div>
    </div>
  );
}
