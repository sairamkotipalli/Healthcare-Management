'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { BookingForm } from '@/components/BookingForm';
import { ALL_DATES, DateFilter, dateQuery, StatusFilter, useFirstRows } from '@/components/ListTools';
import { Skeleton } from '@/components/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { withQuery } from '@/lib/api';
import { downloadCsv, filterByStatus, filterFrom, isOpen, sortAppointments } from '@/lib/appointments';
import { DAY_AND_TIME, formatDate } from '@/lib/format';
import type { Appointment } from '@/lib/types';
import { appointmentsChanged, useData } from '@/lib/useData';

/** Reception's view of every appointment: book for a patient, move a visit, search and export. */
export function ReceptionAppointments() {
  const query = useSearchParams();
  const [dates, setDates] = useState(ALL_DATES);
  const [filter, setFilter] = useState(() => filterFrom(query.get('show')));
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<'new' | Appointment | null>(null);
  const { data, loading } = useData<Appointment[]>(
    dates.from || dates.to ? withQuery('/receptionist/appointments/filter', dateQuery(dates)) : '/receptionist/appointments');

  const term = search.trim().toLowerCase();
  const visits = filterByStatus(sortAppointments(data ?? []), filter)
    .filter(a => `${a.patient.name}\n${a.doctor.name}`.toLowerCase().includes(term));
  const { rows, more } = useFirstRows(visits, `${filter} ${term} ${dates.from} ${dates.to}`);

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Appointments</h1>
          <p className="page-subtitle">All doctors and patients.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setForm('new')}>New appointment</button>
      </header>

      <DateFilter value={dates} onApply={setDates} onClear={() => { setDates(ALL_DATES); setFilter('ALL'); setSearch(''); }} />
      <div className="list-tools">
        <StatusFilter value={filter} onChange={setFilter} />
        <input type="search" className="form-control" aria-label="Search by name" placeholder="Search patient or doctor" value={search} onChange={event => setSearch(event.target.value)} />
        <button type="button" className="btn btn-outline" disabled={!visits.length} onClick={() => downloadCsv(visits, false)}>Export CSV</button>
      </div>

      <div className="card table-container">
        {visits.length ? (
          <table className="data-table stack-table">
            <thead>
              <tr><th>No.</th><th>Patient</th><th>Doctor</th><th>Date and time</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {rows.map(a => (
                <tr key={a.id}>
                  <td data-label="No." className="muted">{a.id}</td>
                  <td data-label="Patient" className="cell-main">{a.patient.name}</td>
                  <td data-label="Doctor">Dr. {a.doctor.name}</td>
                  <td data-label="Date & time">{formatDate(a.appointmentTime, DAY_AND_TIME)}</td>
                  <td data-label="Status"><StatusBadge status={a.status} /></td>
                  <td data-label="Actions">
                    <div className="row-actions">
                      {isOpen(a) && <button type="button" className="btn btn-sm btn-outline" onClick={() => setForm(a)}>Reschedule</button>}
                      <Link className="btn btn-sm btn-outline" prefetch={false} href={`/receptionist/patient-history/${a.patient.id}`}>History</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : loading ? <Skeleton /> : <p className="empty-state">No appointments match. Try another status, name or date range.</p>}
        {more}
      </div>

      {form && <BookingForm forReception moving={form === 'new' ? undefined : form} onClose={() => setForm(null)} onSaved={() => { setForm(null); appointmentsChanged(); }} />}
    </>
  );
}
