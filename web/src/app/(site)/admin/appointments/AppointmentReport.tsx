'use client';
import { useState } from 'react';
import { ALL_DATES, DateFilter, dateQuery, useFirstRows } from '@/components/ListTools';
import { Skeleton } from '@/components/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { withQuery } from '@/lib/api';
import { downloadCsv, sortAppointments } from '@/lib/appointments';
import { formatDate, localDay, money } from '@/lib/format';
import type { Appointment } from '@/lib/types';
import { useData } from '@/lib/useData';

function thisMonth() {
  const now = new Date();
  // Day 0 of next month is the last day of this month
  return { from: localDay(new Date(now.getFullYear(), now.getMonth(), 1)), to: localDay(new Date(now.getFullYear(), now.getMonth() + 1, 0)) };
}

/** Appointments between two dates with their fees, for the administrator to read or export. */
export function AppointmentReport() {
  const [dates, setDates] = useState(thisMonth);
  const { data, loading } = useData<Appointment[]>(withQuery('/admin/appointments/filter', dateQuery(dates)));
  const visits = sortAppointments(data ?? []);
  const { rows, more } = useFirstRows(visits, `${dates.from} ${dates.to}`);

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Appointment report</h1>
          <p className="page-subtitle">This month is shown first. Clear the dates to see everything.</p>
        </div>
      </header>

      <DateFilter value={dates} onApply={setDates} onClear={() => setDates(ALL_DATES)} />
      <div className="list-tools">
        <p role="status">{visits.length} {visits.length === 1 ? 'appointment' : 'appointments'}</p>
        <button type="button" className="btn btn-outline" disabled={!visits.length} onClick={() => downloadCsv(visits, true)}>Export CSV</button>
      </div>

      <div className="card table-container">
        {visits.length ? (
          <table className="data-table stack-table">
            <thead>
              <tr><th>No.</th><th>Date and time</th><th>Patient</th><th>Doctor</th><th>Specialty</th><th className="number">Fee</th><th>Status</th></tr>
            </thead>
            <tbody>
              {rows.map(a => (
                <tr key={a.id}>
                  <td data-label="No." className="muted">{a.id}</td>
                  <td data-label="Date & time">{formatDate(a.appointmentTime, 'd MMM y, h:mm a')}</td>
                  <td data-label="Patient" className="cell-main">{a.patient.name}</td>
                  <td data-label="Doctor">Dr. {a.doctor.name}</td>
                  <td data-label="Specialty">{a.doctor.specialty}</td>
                  <td data-label="Fee" className="number">{money(a.fee)}</td>
                  <td data-label="Status"><StatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : loading ? <Skeleton /> : <p className="empty-state">No appointments between these dates.</p>}
        {more}
      </div>
    </>
  );
}
