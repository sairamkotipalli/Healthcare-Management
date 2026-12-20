'use client';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { FILTERS, type Filter } from '@/lib/appointments';

/** Buttons for all, upcoming, completed, and cancelled or missed. */
export function StatusFilter({ value, onChange }: { value: Filter; onChange: (filter: Filter) => void }) {
  return (
    <div className="chips" role="group" aria-label="Filter by status">
      {FILTERS.map(f => (
        <button key={f.value} type="button" className={`chip ${f.value === value ? 'selected' : ''}`} aria-pressed={f.value === value}
          onClick={() => onChange(f.value)}>{f.label}</button>
      ))}
    </div>
  );
}

export interface Dates { from: string; to: string; }
export const ALL_DATES: Dates = { from: '', to: '' };

/** The server wants whole days: from midnight to the last second. An empty side has no limit. */
export const dateQuery = ({ from, to }: Dates) => ({ startDate: from && `${from}T00:00:00`, endDate: to && `${to}T23:59:59` });

/** From and to. Either may stay empty. */
export function DateFilter({ value, onApply, onClear }: { value: Dates; onApply: (dates: Dates) => void; onClear: () => void }) {
  const [dates, setDates] = useState(value);
  const wrong = !!dates.from && !!dates.to && dates.from > dates.to;
  function apply(event: FormEvent) {
    event.preventDefault();
    if (!wrong) onApply(dates);
  }
  return (
    <form className="date-filter" onSubmit={apply}>
      <div className="form-group">
        <label className="form-label" htmlFor="from-date">From</label>
        <input type="date" className="form-control" id="from-date" value={dates.from} onChange={event => setDates({ ...dates, from: event.target.value })} />
      </div>
      <div className="form-group">
        <label className="form-label" htmlFor="to-date">To</label>
        <input type="date" className="form-control" id="to-date" value={dates.to} aria-invalid={wrong} onChange={event => setDates({ ...dates, to: event.target.value })} />
      </div>
      <button type="submit" className="btn btn-outline">Show dates</button>
      <button type="button" className="btn btn-link" onClick={() => { setDates(ALL_DATES); onClear(); }}>Clear</button>
      {wrong && <span className="invalid-feedback">The first date must be before the second.</span>}
    </form>
  );
}

const STEP = 50;

/** Draws long lists 50 rows at a time; hundreds of rows at once make a phone slow. */
export function useFirstRows<T>(list: T[], resetOn: unknown): { rows: T[]; more: ReactNode } {
  const [count, setCount] = useState(STEP);
  useEffect(() => setCount(STEP), [resetOn]);
  return {
    rows: list.slice(0, count),
    more: list.length > count && (
      <div className="show-more">
        <button type="button" className="btn btn-outline" onClick={() => setCount(count + STEP)}>Show more ({list.length - count} left)</button>
      </div>
    ),
  };
}
