'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ALL_DATES, DateFilter, dateQuery, StatusFilter, useFirstRows } from '@/components/ListTools';
import { Skeleton } from '@/components/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { api, withQuery } from '@/lib/api';
import { filterByStatus, filterFrom, isOpen, sortAppointments, statusOf } from '@/lib/appointments';
import { DAY_AND_TIME, formatDate } from '@/lib/format';
import { toast } from '@/lib/toast';
import type { Appointment } from '@/lib/types';
import { useData } from '@/lib/useData';

/** A doctor's full schedule, with status, name and date filters. */
export function DoctorAppointments() {
  const query = useSearchParams();
  const [dates, setDates] = useState(ALL_DATES);
  const [filter, setFilter] = useState(() => filterFrom(query.get('show')));
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState<number | null>(null);    // this button is off, so a double click sends one request
  const { data, loading, reload } = useData<Appointment[]>(
    dates.from || dates.to ? withQuery('/doctor/appointments/filter', dateQuery(dates)) : '/doctor/appointments');

  const term = search.trim().toLowerCase();
  const visits = filterByStatus(sortAppointments(data ?? []), filter).filter(a => a.patient.name.toLowerCase().includes(term));
  const { rows, more } = useFirstRows(visits, `${filter} ${term} ${dates.from} ${dates.to}`);

  async function complete(a: Appointment) {
    setSaving(a.id);
    try {
      await api(`/doctor/appointments/${a.id}/status?status=COMPLETED`, { method: 'PUT' });
      toast.success(`Visit of ${a.patient.name} completed. You can add the record now.`);
    } catch { /* most likely the patient cancelled meanwhile; the reload shows the current state */ }
    await reload();
    setSaving(null);
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Appointments</h1>
          <p className="page-subtitle">Complete a visit to add its medical record.</p>
        </div>
      </header>

      <DateFilter value={dates} onApply={setDates} onClear={() => { setDates(ALL_DATES); setFilter('ALL'); setSearch(''); }} />
      <div className="list-tools">
        <StatusFilter value={filter} onChange={setFilter} />
        <input type="search" className="form-control" aria-label="Search by name" placeholder="Search by patient" value={search} onChange={event => setSearch(event.target.value)} />
      </div>

      <div className="card table-container">
        {visits.length ? (
          <table className="data-table stack-table">
            <thead>
              <tr><th>Patient</th><th>Date and time</th><th>Status</th><th>Notes</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {rows.map(a => (
                <tr key={a.id}>
                  <td data-label="Patient" className="cell-main">{a.patient.name}</td>
                  <td data-label="Date & time">{formatDate(a.appointmentTime, DAY_AND_TIME)}</td>
                  <td data-label="Status"><StatusBadge status={a.status} /></td>
                  <td data-label="Notes" className="notes-cell" title={a.notes}>{a.notes || '-'}</td>
                  <td data-label="Actions">
                    <div className="row-actions">
                      {isOpen(a) && <button type="button" className="btn btn-sm btn-primary" disabled={saving === a.id} onClick={() => complete(a)}>Complete</button>}
                      {statusOf(a) === 'COMPLETED' && (
                        <Link className="btn btn-sm btn-primary" prefetch={false} href={withQuery(`/doctor/add-medical-record/${a.id}`, { patientName: a.patient.name })}>Add record</Link>
                      )}
                      <Link className="btn btn-sm btn-outline" prefetch={false} href={`/doctor/patient-history/${a.patient.id}`}>History</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : loading ? <Skeleton /> : <p className="empty-state">No appointments match. Try another status, name or date range.</p>}
        {more}
      </div>
    </>
  );
}
