'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ColumnChart } from '@/components/ColumnChart';
import { CountTile } from '@/components/CountTile';
import { Skeleton } from '@/components/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { statusOf } from '@/lib/appointments';
import { formatDate, localDay } from '@/lib/format';
import { toast } from '@/lib/toast';
import type { Appointment, Doctor, Stats } from '@/lib/types';
import { useData } from '@/lib/useData';
import { describeHours } from '@/lib/workingHours';

const STATES: { value: Doctor['availability']; label: string; message: string }[] = [
  { value: 'AVAILABLE', label: 'Available', message: 'You are shown as available' },
  { value: 'UNAVAILABLE', label: 'Busy', message: 'You are shown as busy. Nobody can book you now.' },
];

/** A doctor's start page: today's visits, key figures, the week ahead and the available/busy switch. */
export function DoctorDashboard() {
  const { data: profile, setData: setProfile } = useData<Doctor>('/doctor/profile');
  const { data: stats } = useData<Stats>('/dashboard/doctor');
  const { data: all, loading } = useData<Appointment[]>('/doctor/appointments');
  const [saving, setSaving] = useState(false);

  const booked = (all ?? []).filter(a => statusOf(a) !== 'CANCELLED');
  const on = (day: Date) => booked.filter(a => a.appointmentTime.startsWith(localDay(day)));
  const today = on(new Date()).sort((a, b) => a.appointmentTime.localeCompare(b.appointmentTime));
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() + i);
    return { name: formatDate(day, 'EEEE d MMMM'), tick: formatDate(day, 'EEE'), value: on(day).length };
  });

  async function change(state: (typeof STATES)[number]) {
    setSaving(true);
    try {
      await api('/doctor/availability', { method: 'POST', body: { availability: state.value } });
      if (profile) setProfile({ ...profile, availability: state.value });
      toast.success(state.message);
    } catch { /* api() has shown the reason */ }
    setSaving(false);
  }

  return (
    <div className="doctor-dashboard">
      <header className="page-header">
        <div>
          <h1>Today&apos;s schedule</h1>
          <p className="page-subtitle">{profile && `Dr. ${profile.name}, `}{formatDate(new Date(), 'EEEE, d MMMM y')}</p>
          {profile && (
            <p className="page-subtitle">
              {profile.workingHours ? `Working hours: ${describeHours(profile.workingHours)}. ` : 'Nobody can book you until you set your working hours. '}
              <Link href="/profile">{profile.workingHours ? 'Change' : 'Set working hours'}</Link>
            </p>
          )}
        </div>
        {profile && (
          <div className="availability">
            <span id="availability-label">Accepting visits</span>
            <div className="chips" role="group" aria-labelledby="availability-label">
              {STATES.map(s => (
                <button key={s.value} type="button" className={`chip ${profile.availability === s.value ? 'selected' : ''}`}
                  aria-pressed={profile.availability === s.value} disabled={saving} onClick={() => change(s)}>{s.label}</button>
              ))}
            </div>
          </div>
        )}
      </header>

      <dl className="summary">
        <CountTile label="Today" value={today.length} />
        <CountTile label="Upcoming" value={stats?.upcomingAppointments ?? 0} href="/doctor/appointments?show=UPCOMING" />
        <CountTile label="Patients" value={stats?.totalPatients ?? 0} />
      </dl>

      <div className="columns">
        <section className="card">
          <div className="card-header"><h2>Appointments today</h2><Link href="/doctor/appointments">Full schedule</Link></div>
          {today.length ? (
            <ol className="schedule">
              {today.map(a => (
                <li key={a.id}>
                  <time>{formatDate(a.appointmentTime, 'h:mm a')}</time>
                  <div>
                    <Link className="cell-main" href={`/doctor/patient-history/${a.patient.id}`}>{a.patient.name}</Link>
                    <p className="muted">{a.notes || 'No notes'}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ol>
          ) : loading ? <Skeleton /> : <p className="empty-state">No appointments today.</p>}
        </section>

        <section className="card">
          <div className="card-header"><h2>Next 7 days</h2></div>
          <div className="card-body chart-body"><ColumnChart label="Appointments in the next 7 days" unit="appointments" columns={week} /></div>
        </section>
      </div>
    </div>
  );
}
