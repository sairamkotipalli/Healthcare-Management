import { clockLabel, DAYS, steps, toClock, toMinutes, VISIT_MINUTES } from '@/lib/workingHours';
import { titleCase } from '@/lib/format';
import type { WorkingHours } from '@/lib/types';

const FIRST = '06:00', LAST = '22:00';

export const USUAL_HOURS: WorkingHours = { days: DAYS.slice(0, 5), start: '09:00', end: '17:00' };

interface Props { id: string; value: WorkingHours; onChange: (hours: WorkingHours) => void; hint?: string; }

/** Working days as buttons, start and end as drop-downs. Choosing instead of typing means booking can rely on it. */
export function WorkingHoursPicker({ id, value, onChange, hint }: Props) {
  const none = !value.days.length;
  const toggle = (day: string) => onChange({ ...value, days: DAYS.filter(d => (d === day) !== value.days.includes(d)) });

  function start(from: string) {
    // Keep the end after the start, so the pair is valid at every moment
    const end = toMinutes(value.end) > toMinutes(from) ? value.end : toClock(toMinutes(from) + VISIT_MINUTES);
    onChange({ ...value, start: from, end });
  }

  return (
    <fieldset className="working-hours form-group" aria-describedby={none ? `${id}-error` : undefined}>
      <legend className="form-label">Working days and hours</legend>
      <div className="week">
        {DAYS.map((day, i) => (
          <button key={day} id={i === 0 ? id : undefined} type="button" className={`week-day ${value.days.includes(day) ? 'selected' : ''}`}
            aria-pressed={value.days.includes(day)} aria-label={titleCase(day)} onClick={() => toggle(day)}>{titleCase(day).slice(0, 3)}</button>
        ))}
      </div>
      <div className="hours">
        <label><span>From</span>
          <select className="form-control" value={value.start} onChange={event => start(event.target.value)}>
            {steps(FIRST, LAST).map(t => <option key={t} value={t}>{clockLabel(t)}</option>)}
          </select>
        </label>
        <label><span>To</span>
          <select className="form-control" value={value.end} onChange={event => onChange({ ...value, end: event.target.value })}>
            {/* Every visit that fits ends at a possible closing time */}
            {steps(value.start, LAST).map(t => toClock(toMinutes(t) + VISIT_MINUTES)).map(t => <option key={t} value={t}>{clockLabel(t)}</option>)}
          </select>
        </label>
      </div>
      {none ? <span className="invalid-feedback" id={`${id}-error`}>Choose at least one working day.</span> : hint && <p className="muted hint">{hint}</p>}
    </fieldset>
  );
}
