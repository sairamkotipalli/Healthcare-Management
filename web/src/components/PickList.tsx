'use client';
import { useId, useState, type ReactNode } from 'react';

interface Props<T> {
  items: T[];
  value: number | null;
  onChange: (id: number) => void;
  /** Name of the list for screen readers, for example "Doctor". */
  label: string;
  placeholder: string;
  /** Text the search looks at. */
  text: (item: T) => string;
  /** Entries that are shown but cannot be chosen. */
  blocked?: (item: T) => boolean;
  children: (item: T) => ReactNode;
}

/** A list to choose one entry from, with a search box on top. Used where a drop-down would be too long to scroll. */
export function PickList<T extends { id: number }>({ items, value, onChange, label, placeholder, text, blocked, children }: Props<T>) {
  const [search, setSearch] = useState('');
  const group = useId();
  const term = search.trim().toLowerCase();
  const found = items.filter(item => text(item).toLowerCase().includes(term));

  return (
    <div className="pick-list">
      <input type="search" className="form-control find" aria-label={placeholder} placeholder={placeholder} value={search}
        onChange={event => setSearch(event.target.value)} onKeyDown={event => event.key === 'Enter' && event.preventDefault()} />
      <div className="entries" role="radiogroup" aria-label={label}>
        {found.map(item => {
          const off = blocked?.(item) ?? false;
          return (
            <label key={item.id} className={`entry ${item.id === value ? 'selected' : ''} ${off ? 'off' : ''}`}>
              <input type="radio" className="sr-only" name={group} disabled={off} checked={item.id === value} onChange={() => onChange(item.id)} />
              {children(item)}
            </label>
          );
        })}
        {!found.length && <p className="muted none">Nothing matches this search.</p>}
      </div>
    </div>
  );
}
