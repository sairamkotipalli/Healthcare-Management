'use client';
import { useId, useState } from 'react';
import { fee } from '@/lib/format';
import type { Doctor } from '@/lib/types';
import { Avatar } from './Avatar';

/** Choose a doctor from a list with picture, specialty and fee. The search looks at name and specialty. */
export function DoctorPicker({ doctors, value, onChange }: { doctors: Doctor[]; value: number | null; onChange: (id: number) => void }) {
  const [search, setSearch] = useState('');
  const group = useId();
  const term = search.trim().toLowerCase();
  const found = doctors.filter(d => `${d.name} ${d.specialty}`.toLowerCase().includes(term));

  return (
    <div className="doctor-picker">
      <input type="search" className="form-control find" aria-label="Find a doctor" placeholder="Find by name or specialty"
        value={search} onChange={event => setSearch(event.target.value)} onKeyDown={event => event.key === 'Enter' && event.preventDefault()} />
      <div className="doctors" role="radiogroup" aria-label="Doctor">
        {found.map(d => (
          <label key={d.id} className={`doctor ${d.id === value ? 'selected' : ''}`}>
            <input type="radio" className="sr-only" name={group} checked={d.id === value} onChange={() => onChange(d.id)} />
            <Avatar name={d.name} photo={d.photoUrl} />
            <span className="who"><strong>Dr. {d.name}</strong><span className="muted">{d.specialty}</span></span>
            <span className="side">
              {!!d.consultationFee && <span>{fee(d.consultationFee)}</span>}
              {d.availability === 'UNAVAILABLE' && <span className="muted">Busy</span>}
            </span>
          </label>
        ))}
        {!found.length && <p className="muted none">No doctor matches.</p>}
      </div>
    </div>
  );
}
