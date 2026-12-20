'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { formatDate } from '@/lib/format';
import type { MedicalRecord } from '@/lib/types';
import { useData } from '@/lib/useData';
import { Skeleton } from './Skeleton';

/**
 * Past visits of one patient. Doctors and reception see the same page, but each role has its own address
 * on the server because the rules differ: a doctor may only open patients they have an appointment with.
 */
export function PatientHistory({ role }: { role: 'doctor' | 'receptionist' }) {
  const { id } = useParams<{ id: string }>();
  const { data = [], loading } = useData<MedicalRecord[]>(`/${role}/patients/${id}/history`);
  const visits = [...data].reverse();      // the server sends the oldest first

  return (
    <div className="history-page">
      <header className="page-header">
        <div>
          <h1>{data[0]?.patient.name || 'Patient'}: medical history</h1>
          <p className="page-subtitle">Patient no. {id}, newest visit first</p>
        </div>
        <Link className="btn btn-outline" href={`/${role}/appointments`}>Back to appointments</Link>
      </header>

      {visits.map(visit => (
        <article key={visit.id} className="card">
          <div className="card-header">
            <h2>{formatDate(visit.recordDate, 'd MMMM y, h:mm a')}</h2>
            <span className="muted">Dr. {visit.doctor.name}, {visit.doctor.specialty}</span>
          </div>
          <div className="card-body">
            <dl>
              <dt>Diagnosis</dt><dd><strong>{visit.diagnosis || '-'}</strong></dd>
              <dt>Symptoms</dt><dd>{visit.symptoms || '-'}</dd>
              {visit.bp && <><dt>Blood pressure</dt><dd>{visit.bp}</dd></>}
              <dt>Medicines</dt>
              <dd>
                {visit.prescription.length ? (
                  <ul>{visit.prescription.map((m, i) => <li key={i}>{m.medicationName} <span className="muted">{m.dosage}, {m.frequency}</span></li>)}</ul>
                ) : 'None'}
              </dd>
              {visit.notes && <><dt>Notes</dt><dd>{visit.notes}</dd></>}
            </dl>
            <Link className="btn btn-sm btn-outline" href={`/print/prescription/${visit.id}`}>View prescription</Link>
          </div>
        </article>
      ))}

      {!visits.length && (loading ? <div className="card"><Skeleton /></div> : <p className="card empty-state">No earlier visits are recorded for this patient.</p>)}
    </div>
  );
}
