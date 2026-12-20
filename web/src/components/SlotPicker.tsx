'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate, localDay } from '@/lib/format';
import type { Doctor, WorkingHours } from '@/lib/types';
import { clockLabel, closedReason, describeHours, steps, toClock, toMinutes, VISIT_MINUTES, worksOn } from '@/lib/workingHours';

interface Booked { start: string; end: string; }
interface Props {
  doctor: Doctor | null;
  /** When moving an appointment: its present time, which does not clash with itself. */
  currentTime?: string;
  /** "YYYY-MM-DDTHH:mm", or an empty text while no usable time is chosen. Must be a stable function. */
  onChange: (time: string) => void;
}

const PARTS = [{ name: 'Morning', from: '00:00', to: '12:00' }, { name: 'Afternoon', from: '12:00', to: '17:00' }, { name: 'Evening', from: '17:00', to: '24:00' }];

const isPast = (date: string, time: string) => new Date(`${date}T${time}`).getTime() <= Date.now();

const nextDays = (count: number) => Array.from({ length: count }, (_, i) => {
  const day = new Date();
  day.setDate(day.getDate() + i);
  return day;
});

/** The first day with working time left: today, unless the doctor is off or has finished. */
function firstOpenDay(hours: WorkingHours): string {
  const open = nextDays(7).map(localDay).find(day => worksOn(hours, day) && steps(hours.start, hours.end).some(t => !isPast(day, t)));
  return open ?? localDay();
}

/** Day and time buttons, limited to the doctor's working hours. */
export function SlotPicker({ doctor, currentTime, onChange }: Props) {
  const closed = doctor && closedReason(doctor);
  const usable = doctor && !closed ? doctor.workingHours! : null;
  // Nothing can be chosen now, so nothing chosen earlier may be sent
  useEffect(() => { if (!usable) onChange(''); }, [usable, onChange]);

  if (!doctor) return <div className="slot-picker"><p className="hint">Choose a doctor first to see free times.</p></div>;
  if (!usable) return <div className="slot-picker"><p className="hint warn">Dr. {doctor.name} cannot be booked: {closed!.toLowerCase()}.</p></div>;
  // The key starts over with a fresh day and no time when another doctor is chosen
  return <OpenSlots key={doctor.id} doctor={doctor} hours={usable} currentTime={currentTime} onChange={onChange} />;
}

function OpenSlots({ doctor, hours, currentTime = '', onChange }: Props & { doctor: Doctor; hours: WorkingHours }) {
  const current = currentTime.replace(' ', 'T').slice(0, 16);
  const today = localDay();
  const [date, setDate] = useState(() => (current.slice(0, 10) >= today && worksOn(hours, current.slice(0, 10)) ? current.slice(0, 10) : firstOpenDay(hours)));
  const [time, setTime] = useState(() => (date === current.slice(0, 10) ? current.slice(11) : ''));
  const [booked, setBooked] = useState<Booked[] | null>(null);    // null while loading
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let wanted = true;       // false once another day was chosen
    setBooked(null);
    setFailed(false);
    api<Booked[]>(`/availability/booked/${doctor.id}?date=${date}`, { quiet: true })
      .then(answer => { if (wanted) setBooked(answer); })
      .catch(() => { if (wanted) { setBooked([]); setFailed(true); } });
    return () => { wanted = false; };
  }, [doctor.id, date]);

  const working = worksOn(hours, date);
  const slots = working ? steps(hours.start, hours.end).map(start => {
    const end = toClock(toMinutes(start) + VISIT_MINUTES);
    const taken = `${date}T${start}` !== current && (booked ?? []).some(b => end > b.start.slice(0, 5) && start < b.end.slice(0, 5));
    return { start, taken, off: taken || isPast(date, start) };
  }) : [];

  // Only an offered, free time counts as chosen, so the form cannot be sent with any other
  const value = slots.some(s => s.start === time && !s.off) ? `${date}T${time}` : '';
  useEffect(() => onChange(value), [value, onChange]);

  const pickDay = (day: string) => {
    if (!day || day === date) return;
    setDate(day);
    setTime('');
  };

  return (
    <div className="slot-picker">
      <p className="hint works">Dr. {doctor.name} works {describeHours(hours)}.</p>
      <div className="days" role="group" aria-label="Day">
        {nextDays(7).map(day => {
          const id = localDay(day), off = !worksOn(hours, id);
          return (
            <button key={id} type="button" className={`day ${id === date ? 'selected' : ''}`} aria-pressed={id === date} disabled={off}
              title={off ? 'Not a working day' : undefined} onClick={() => pickDay(id)}>
              <span>{id === today ? 'Today' : formatDate(day, 'EEE')}</span><strong>{day.getDate()}</strong><span>{off ? 'Off' : formatDate(day, 'MMM')}</span>
            </button>
          );
        })}
      </div>

      <label className="other"><span>Another date</span>
        <input type="date" className="form-control" min={today} value={date} onChange={event => pickDay(event.target.value)} />
      </label>

      {!working && <p className="hint warn">Dr. {doctor.name} does not work on {formatDate(date, 'EEEE')}s. Choose another day.</p>}
      {working && booked && slots.every(s => s.off) && <p className="hint warn">No free times are left on this day. Choose another day.</p>}

      <div className={booked ? '' : 'loading'}>
        {PARTS.map(part => ({ ...part, slots: slots.filter(s => s.start >= part.from && s.start < part.to) })).filter(part => part.slots.length).map(part => (
          <div key={part.name} role="group" aria-label={part.name}>
            <p className="group-name">{part.name}</p>
            <div className="slots">
              {part.slots.map(s => (
                <button key={s.start} type="button" className={`slot ${s.start === time && !s.off ? 'selected' : ''} ${s.taken ? 'taken' : ''}`}
                  aria-pressed={s.start === time && !s.off} title={s.taken ? 'Already booked' : undefined} disabled={s.off || !booked} onClick={() => setTime(s.start)}>
                  {clockLabel(s.start)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {failed && <p className="hint">Could not load booked times. You can still choose one; it is checked when you book.</p>}
    </div>
  );
}
