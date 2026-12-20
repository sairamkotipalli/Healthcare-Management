'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate, localDay } from '@/lib/format';

interface Booked { start: string; end: string; }
interface Props {
  doctorId: number | null;
  /** When moving an appointment: its present time, which does not clash with itself. */
  currentTime?: string;
  /** "YYYY-MM-DDTHH:mm", or an empty text while no usable time is chosen. Must be a stable function. */
  onChange: (time: string) => void;
}

const PARTS = [{ name: 'Morning', from: 9, to: 12 }, { name: 'Afternoon', from: 12, to: 17 }, { name: 'Evening', from: 17, to: 20 }];
const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Day and time buttons. Times the doctor is already booked for are struck through. */
export function SlotPicker({ doctorId, currentTime = '', onChange }: Props) {
  const current = currentTime.replace(' ', 'T').slice(0, 16);
  const today = localDay();
  const [date, setDate] = useState(current.slice(0, 10) || today);
  const [time, setTime] = useState(current.slice(11));
  const [booked, setBooked] = useState<Booked[] | null>(null);    // null while loading
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!doctorId) return;
    let wanted = true;       // false once another doctor or day was chosen
    setBooked(null);
    setFailed(false);
    api<Booked[]>(`/availability/booked/${doctorId}?date=${date}`, { quiet: true })
      .then(answer => { if (wanted) setBooked(answer); })
      .catch(() => { if (wanted) { setBooked([]); setFailed(true); } });
    return () => { wanted = false; };
  }, [doctorId, date]);

  const past = (t: string) => new Date(`${date}T${t}`).getTime() <= Date.now();
  const taken = (from: string, to = from) => `${date}T${from}` !== current
    && (booked ?? []).some(b => (to === from ? from >= b.start.slice(0, 5) : to > b.start.slice(0, 5)) && from < b.end.slice(0, 5));

  const isPast = !!time && past(time);
  const isTaken = !!time && taken(time);
  // An unusable time counts as "not chosen", so the form cannot be sent with it
  const value = doctorId && time && !isPast && !isTaken ? `${date}T${time}` : '';
  useEffect(() => onChange(value), [value, onChange]);

  if (!doctorId) return <div className="slot-picker"><p className="hint">Choose a doctor first to see free times.</p></div>;

  const pickDay = (day: string) => {
    if (!day || day === date) return;
    setDate(day);
    setTime('');
  };
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() + i);
    return day;
  });

  return (
    <div className="slot-picker">
      <div className="days" role="group" aria-label="Day">
        {week.map(day => {
          const id = localDay(day);
          return (
            <button key={id} type="button" className={`day ${id === date ? 'selected' : ''}`} aria-pressed={id === date} onClick={() => pickDay(id)}>
              <span>{id === today ? 'Today' : formatDate(day, 'EEE')}</span><strong>{day.getDate()}</strong><span>{formatDate(day, 'MMM')}</span>
            </button>
          );
        })}
      </div>

      <label className="other"><span>Another date</span>
        <input type="date" className="form-control" min={today} value={date} onChange={event => pickDay(event.target.value)} />
      </label>

      <div className={booked ? '' : 'loading'}>
        {PARTS.map(part => (
          <div key={part.name} role="group" aria-label={part.name}>
            <p className="group-name">{part.name}</p>
            <div className="slots">
              {Array.from({ length: (part.to - part.from) * 2 }, (_, i) => {
                const start = clock(part.from * 60 + i * 30), end = clock(part.from * 60 + i * 30 + 30);
                const isBooked = taken(start, end), off = isBooked || past(start);
                return (
                  <button key={start} type="button" className={`slot ${start === time && !off ? 'selected' : ''} ${isBooked ? 'taken' : ''}`}
                    aria-pressed={start === time} title={isBooked ? 'Already booked' : undefined} disabled={off || !booked} onClick={() => setTime(start)}>
                    {formatDate(`${date}T${start}`, 'h:mm a')}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <label className="other"><span>Another time</span>
        <input type="time" className="form-control" value={time} onChange={event => setTime(event.target.value)} />
      </label>
      {isPast && <p className="hint warn">That time has already passed.</p>}
      {isTaken && <p className="hint warn">The doctor is already booked at that time.</p>}
      {failed && <p className="hint">Could not load booked times. You can still choose one; it is checked when you book.</p>}
    </div>
  );
}
