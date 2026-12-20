'use client';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { forServer } from '@/lib/appointments';
import { toast } from '@/lib/toast';
import type { Appointment, Doctor, Patient } from '@/lib/types';
import { useData } from '@/lib/useData';
import { DoctorPicker } from './DoctorPicker';
import { Field } from './Field';
import { Modal } from './Modal';
import { SlotPicker } from './SlotPicker';

interface Props {
  /** Reception also chooses the patient. */
  forReception?: boolean;
  /** Set to move this appointment; patient and doctor then stay as they are. */
  moving?: Appointment;
  onClose: () => void;
  onSaved: () => void;
}

/** One form for a patient's own booking, a booking by reception, and moving an appointment. */
export function BookingForm({ forReception = false, moving, onClose, onSaved }: Props) {
  const { data: doctors = [] } = useData<Doctor[]>(moving ? null : '/patient/doctors');
  const { data: patients = [] } = useData<Patient[]>(forReception && !moving ? '/receptionist/patients' : null);
  const [search, setSearch] = useState('');
  const [patientId, setPatientId] = useState<number | null>(moving?.patient.id ?? null);
  const [doctorId, setDoctorId] = useState<number | null>(moving?.doctor.id ?? null);
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState(moving?.notes ?? '');
  const [checked, setChecked] = useState(false);     // show what is missing only after trying to save
  const [saving, setSaving] = useState(false);

  const found = patients.filter(p => p.id === patientId || p.name.toLowerCase().includes(search.trim().toLowerCase()));

  async function save(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (!doctorId || !time || (forReception && !patientId)) return;
    setSaving(true);
    const visit = { appointmentTime: forServer(time), notes };
    try {
      if (moving) await api(`/receptionist/appointment-reschedule/${moving.id}`, { method: 'PUT', body: { ...visit, patientId, doctorId } });
      else if (forReception) await api('/receptionist/appointment', { method: 'POST', body: { ...visit, patientId, doctorId } });
      else await api(`/patient/appointment?doctorId=${doctorId}`, { method: 'POST', body: visit });
      toast.success(moving ? 'Appointment moved to the new time' : 'Appointment booked');
      onSaved();
    } catch {
      setSaving(false);      // api() has shown the reason; the form stays open with everything filled in
    }
  }

  return (
    <Modal title={moving ? 'Reschedule appointment' : forReception ? 'New appointment' : 'Book an appointment'} onClose={onClose}>
      <form className="modal-body" onSubmit={save} noValidate>
        {moving && <p className="form-group">{moving.patient.name} with Dr. {moving.doctor.name}</p>}

        {forReception && !moving && (
          <Field id="book-patient" label="Patient" error={checked && !patientId && 'Select a patient.'}>
            <input type="search" className="form-control" aria-label="Find a patient by name" placeholder="Find by name"
              value={search} onChange={event => setSearch(event.target.value)} onKeyDown={event => event.key === 'Enter' && event.preventDefault()} />
            <select className="form-control" id="book-patient" value={patientId ?? ''} onChange={event => setPatientId(Number(event.target.value) || null)}>
              <option value="">Select a patient</option>
              {found.map(p => <option key={p.id} value={p.id}>{p.name} (No. {p.id})</option>)}
            </select>
          </Field>
        )}

        {!moving && (
          <div className="form-group">
            <p className="form-label">Doctor</p>
            <DoctorPicker doctors={doctors} value={doctorId} onChange={setDoctorId} />
            {checked && !doctorId && <span className="invalid-feedback">Select a doctor.</span>}
          </div>
        )}

        <div className="form-group">
          <p className="form-label">Date and time</p>
          <SlotPicker doctorId={doctorId} currentTime={moving?.appointmentTime} onChange={setTime} />
          {checked && doctorId && !time && <span className="invalid-feedback">Choose a free time.</span>}
        </div>

        <Field id="book-notes" label={<>{forReception ? 'Notes' : 'Reason for the visit'} <span className="muted">(optional)</span></>}>
          <textarea className="form-control" id="book-notes" rows={forReception ? 2 : 3} maxLength={255} value={notes} onChange={event => setNotes(event.target.value)} />
        </Field>

        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Close</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : moving ? 'Save new time' : forReception ? 'Book appointment' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
