'use client';
import { useParams, useRouter } from 'next/navigation';
import { Skeleton } from '@/components/Skeleton';
import { useUser } from '@/lib/session';
import { formatDate } from '@/lib/format';
import type { MedicalRecord } from '@/lib/types';
import { useData } from '@/lib/useData';
import { cameFromThisSite } from '@/lib/visited';

/** Printed on every prescription. Replace with the real hospital before using the site. */
const HOSPITAL = {
  name: 'LTM Healthcare',
  address: '4500 Medical Center Drive, Suite 200, Chennai, TN 630620',
  contact: 'Ph: +91 9234675799 | appointments@healthcare.com',
};

/** One prescription laid out as an A4 sheet. Printing hides the site around it (see styles/_print.scss). */
export function Prescription() {
  const { id } = useParams<{ id: string }>();
  const { data: record, loading } = useData<MedicalRecord>(`/medical-records/${id}`, { every: 3_600_000 });
  const router = useRouter();
  const role = useUser()?.role;

  /** Back to the list or history it came from. Opened directly, there is no earlier page to return to. */
  function back() {
    if (cameFromThisSite()) router.back();
    else router.push(role === 'PATIENT' ? '/patient/medical-records' : `/${role?.toLowerCase()}/appointments`);
  }

  if (!record) {
    return loading ? <div className="card"><Skeleton rows={6} /></div> : (
      <div className="card empty-state">
        <p>This record does not exist, or your account may not open it.</p>
        <button type="button" className="btn btn-outline" onClick={back}>Back</button>
      </div>
    );
  }

  const { patient, doctor } = record;
  const date = formatDate(record.recordDate, 'd MMM y');
  return (
    <div className="prescription-page">
      <div className="print-actions no-print">
        <button type="button" className="btn btn-outline" onClick={back}>Back</button>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print</button>
      </div>

      <div className="print-container">
        <header className="prescription-header">
          <div className="hospital-branding"><h2>{HOSPITAL.name}</h2><p>{HOSPITAL.address}</p><p>{HOSPITAL.contact}</p></div>
          <div className="prescription-title"><h1>Prescription</h1><p><strong>Record no.</strong> {record.id}</p><p><strong>Date:</strong> {date}</p></div>
        </header>

        <section className="info-section">
          <h3>Patient</h3>
          <div className="info-grid">
            <div className="info-item"><span>Name:</span> {patient.name}</div>
            <div className="info-item"><span>Age:</span> {record.age || '-'}</div>
            <div className="info-item"><span>Phone:</span> {patient.phone || '-'}</div>
            <div className="info-item info-full"><span>Address:</span> {patient.address || '-'}</div>
            <div className="info-item info-full"><span className="text-danger"><strong>Allergies:</strong></span> {record.allergies || 'None known'}</div>
          </div>
        </section>

        <section className="info-section">
          <h3>Clinical summary</h3>
          <div className="info-grid">
            <div className="info-item info-full"><span>Vitals:</span> Blood pressure {record.bp || '-'}, weight {record.weight ?? '-'} kg, height {record.height ?? '-'} cm</div>
            <div className="info-item info-full"><span>Symptoms:</span> {record.symptoms || '-'}</div>
            <div className="info-item info-full"><span>Diagnosis:</span> <strong>{record.diagnosis || '-'}</strong></div>
          </div>
        </section>

        <section className="medication-section">
          <h3>&#8478; Medicines</h3>
          {record.prescription.length ? (
            <table className="med-table">
              <thead><tr><th>Medicine</th><th>Dosage</th><th>How often</th><th>Route</th><th>Purpose</th></tr></thead>
              <tbody>
                {record.prescription.map((m, i) => (
                  <tr key={i}><td><strong>{m.medicationName}</strong></td><td>{m.dosage}</td><td>{m.frequency}</td><td>{m.route}</td><td>{m.purpose}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">No medicines were prescribed at this visit.</p>}
          {record.notes && <div className="notes-box"><strong>Instructions</strong><p>{record.notes}</p></div>}
        </section>

        <footer className="prescription-footer">
          <div className="doctor-info"><h3>Dr. {doctor.name}</h3><p>{doctor.specialty}</p>{doctor.phone && <p>Ph: {doctor.phone}</p>}{doctor.email && <p>Email: {doctor.email}</p>}</div>
          <div className="signature-box"><div className="signature-line" /><p>Doctor&apos;s signature</p><p>Date: {date}</p></div>
        </footer>
      </div>
    </div>
  );
}
