'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Avatar } from '@/components/Avatar';
import { BookingForm } from '@/components/BookingForm';
import { StatusFilter, useFirstRows } from '@/components/ListTools';
import { Modal } from '@/components/Modal';
import { Skeleton } from '@/components/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { downloadCalendarFile, filterByStatus, filterFrom, isUpcoming, sortAppointments } from '@/lib/appointments';
import { DAY_AND_TIME, formatDate } from '@/lib/format';
import { toast } from '@/lib/toast';
import type { Appointment } from '@/lib/types';
import { appointmentsChanged, useData } from '@/lib/useData';

/** A patient's appointments: book with a free-time picker, cancel, and save a visit to a calendar. */
export function PatientAppointments() {
  const router = useRouter();
  const query = useSearchParams();
  const { data, loading } = useData<Appointment[]>('/patient/appointments');
  const [filter, setFilter] = useState(() => filterFrom(query.get('show')));
  const [booking, setBooking] = useState(false);
  const [cancelling, setCancelling] = useState<Appointment | null>(null);
  const [busy, setBusy] = useState(false);

  // The dashboard's Book button opens this page with ?book=1. Taken out of the address again,
  // so reloading or going back does not open the form a second time.
  const book = query.get('book');
  useEffect(() => {
    if (!book) return;
    setBooking(true);
    router.replace('/patient/appointments');
  }, [book, router]);

  const visits = filterByStatus(sortAppointments(data ?? []), filter);
  const { rows, more } = useFirstRows(visits, filter);

  async function cancel() {
    if (!cancelling) return;
    setBusy(true);
    try {
      await api(`/patient/appointments/${cancelling.id}/cancel`, { method: 'PUT', body: {} });
      toast.success('Appointment cancelled');
    } catch {
      // Most likely the doctor changed it meanwhile; loading again shows the current state
    }
    setBusy(false);
    setCancelling(null);
    appointmentsChanged();
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>My appointments</h1>
          <p className="page-subtitle">Book a visit, or cancel one that is still to come.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setBooking(true)}>Book appointment</button>
      </header>

      <div className="list-tools"><StatusFilter value={filter} onChange={setFilter} /></div>

      <div className="card table-container">
        {visits.length ? (
          <table className="data-table stack-table">
            <thead>
              <tr><th>Doctor</th><th>Specialty</th><th>Date and time</th><th>Status</th><th>Notes</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {rows.map(a => (
                <tr key={a.id}>
                  <td data-label="Doctor" className="cell-main"><span className="person"><Avatar name={a.doctor.name} photo={a.doctor.photoUrl} />Dr. {a.doctor.name}</span></td>
                  <td data-label="Specialty">{a.doctor.specialty}</td>
                  <td data-label="Date & time">{formatDate(a.appointmentTime, DAY_AND_TIME)}</td>
                  <td data-label="Status"><StatusBadge status={a.status} /></td>
                  <td data-label="Notes" className="notes-cell" title={a.notes}>{a.notes || '-'}</td>
                  <td data-label="Actions">
                    {isUpcoming(a) ? (
                      <div className="row-actions">
                        <button type="button" className="btn btn-sm btn-outline" onClick={() => downloadCalendarFile(a)}>Add to calendar</button>
                        <button type="button" className="btn btn-sm btn-quiet-danger" onClick={() => setCancelling(a)}>Cancel</button>
                      </div>
                    ) : <span className="no-action" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : loading ? <Skeleton /> : <p className="empty-state">{data?.length ? 'No appointments in this list.' : 'You have no appointments yet.'}</p>}
        {more}
      </div>

      {cancelling && (
        <Modal title="Cancel this appointment?" question onClose={() => setCancelling(null)}>
          <div className="modal-body">
            <p>Dr. {cancelling.doctor.name}, {formatDate(cancelling.appointmentTime, 'EEEE, d MMMM, h:mm a')}. The time will be offered to other patients and the doctor will be told.</p>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setCancelling(null)}>Keep it</button>
              <button type="button" className="btn btn-danger" disabled={busy} onClick={cancel}>{busy ? 'Cancelling...' : 'Cancel appointment'}</button>
            </div>
          </div>
        </Modal>
      )}
      {booking && <BookingForm onClose={() => setBooking(false)} onSaved={() => { setBooking(false); appointmentsChanged(); }} />}
    </>
  );
}
