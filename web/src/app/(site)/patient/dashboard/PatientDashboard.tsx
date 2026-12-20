'use client';
import Link from 'next/link';
import { Avatar } from '@/components/Avatar';
import { CountTile } from '@/components/CountTile';
import { Skeleton } from '@/components/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { downloadCalendarFile, isUpcoming, sortAppointments, statusOf } from '@/lib/appointments';
import { formatDate, localDay, toDate } from '@/lib/format';
import type { Appointment, MedicalRecord, Patient } from '@/lib/types';
import { useData } from '@/lib/useData';

/** Counts calendar days, so a visit at 9 AM tomorrow is "tomorrow" even when it is 10 hours away. */
function timeUntil(visit: Appointment): string {
  const start = toDate(visit.appointmentTime);
  const minutes = Math.round((start.getTime() - Date.now()) / 60000);
  if (minutes < 60) return `in ${Math.max(minutes, 1)} min`;
  const days = Math.round((toDate(`${localDay(start)}T00:00`).getTime() - toDate(`${localDay()}T00:00`).getTime()) / 86_400_000);
  return days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
}

/** World Health Organization groups for adults. Children need growth charts instead. */
const bmiGroup = (bmi: number) => (bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese');

/** A patient's start page: the next visit, recent appointments and vitals from the latest record. */
export function PatientDashboard() {
  const { data: profile } = useData<Patient>('/patient/profile');
  const { data: all, loading } = useData<Appointment[]>('/patient/appointments');
  const { data: records } = useData<MedicalRecord[]>('/patient/medicalrecords');

  const visits = sortAppointments(all ?? []);
  const next = visits.find(isUpcoming);
  const latest = [...(records ?? [])].sort((a, b) => b.recordDate.localeCompare(a.recordDate))[0];
  const bmi = latest?.weight && latest.height && (latest.age ?? 18) >= 18 ? Number((latest.weight / (latest.height / 100) ** 2).toFixed(1)) : null;

  return (
    <div className="patient-dashboard">
      <header className="page-header">
        <div>
          <h1>{profile?.name || 'Your dashboard'}</h1>
          <p className="page-subtitle">{formatDate(new Date(), 'EEEE, d MMMM y')}</p>
        </div>
        <Link className="btn btn-primary" href="/patient/appointments?book=1">Book appointment</Link>
      </header>

      {next && (
        <section className="card next" aria-labelledby="next-title">
          <Avatar className="next-photo" name={next.doctor.name} photo={next.doctor.photoUrl} />
          <div className="next-text">
            <h2 id="next-title">Next appointment {timeUntil(next)}</h2>
            <p className="when">{formatDate(next.appointmentTime, 'EEEE, d MMMM, h:mm a')}</p>
            <p className="muted">Dr. {next.doctor.name}, {next.doctor.specialty}</p>
          </div>
          <div className="row-actions">
            <button type="button" className="btn btn-outline" onClick={() => downloadCalendarFile(next)}>Add to calendar</button>
            <Link className="btn btn-outline" href="/patient/appointments?show=UPCOMING">View or cancel</Link>
          </div>
        </section>
      )}

      <dl className="summary">
        <CountTile label="Upcoming" value={visits.filter(isUpcoming).length} href="/patient/appointments?show=UPCOMING" />
        <CountTile label="Completed" value={visits.filter(a => statusOf(a) === 'COMPLETED').length} href="/patient/appointments?show=COMPLETED" />
        <CountTile label="All appointments" value={visits.length} href="/patient/appointments" />
        <CountTile label="Medical records" value={records?.length ?? 0} href="/patient/medical-records" />
      </dl>

      <div className="columns">
        <section className="card">
          <div className="card-header"><h2>Appointments</h2><Link href="/patient/appointments">See all</Link></div>
          {!visits.length && (loading ? <Skeleton /> : <p className="empty-state">No appointments yet.</p>)}
          <ul className="visits">
            {visits.slice(0, 5).map(a => (
              <li key={a.id}>
                <Avatar name={a.doctor.name} photo={a.doctor.photoUrl} />
                <div><strong>Dr. {a.doctor.name}</strong><p className="muted">{a.doctor.specialty}</p></div>
                <span className="visit-time">{formatDate(a.appointmentTime, 'd MMM, h:mm a')}</span>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        </section>

        {latest && (
          <section className="card">
            <div className="card-header"><h2>Latest vitals</h2><span className="muted">{formatDate(latest.recordDate, 'd MMM y')}</span></div>
            <dl className="vitals">
              <div><dt>Blood pressure</dt><dd>{latest.bp || '-'}</dd></div>
              <div><dt>Weight</dt><dd>{latest.weight ? `${latest.weight} kg` : '-'}</dd></div>
              <div><dt>Height</dt><dd>{latest.height ? `${latest.height} cm` : '-'}</dd></div>
              <div><dt>Age</dt><dd>{latest.age || '-'}</dd></div>
              {bmi !== null && <div><dt>Body mass index</dt><dd>{bmi} <span className="muted">{bmiGroup(bmi)}</span></dd></div>}
            </dl>
            {bmi !== null && bmiGroup(bmi) !== 'Normal' && <p className="note muted">BMI is only a rough guide. Ask your doctor what it means for you.</p>}
          </section>
        )}
      </div>
    </div>
  );
}
