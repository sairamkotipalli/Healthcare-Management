'use client';
import Link from 'next/link';
import { Skeleton } from '@/components/Skeleton';
import { formatDate } from '@/lib/format';
import type { MedicalRecord } from '@/lib/types';
import { useData } from '@/lib/useData';

/** A patient's past visits with a link to each prescription. */
export function MedicalRecords() {
  const { data = [], loading } = useData<MedicalRecord[]>('/patient/medicalrecords');
  const records = [...data].sort((a, b) => b.recordDate.localeCompare(a.recordDate));

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Medical records</h1>
          <p className="page-subtitle">Past visits and the prescriptions written at each one.</p>
        </div>
      </header>
      <div className="card table-container">
        {records.length ? (
          <table className="data-table stack-table">
            <thead>
              <tr><th>Date</th><th>Doctor</th><th>Diagnosis</th><th>Medicines</th><th>Notes</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {records.map(r => (
                <tr key={r.id}>
                  <td data-label="Date">{formatDate(r.recordDate, 'd MMM y')}</td>
                  <td data-label="Doctor" className="cell-main">Dr. {r.doctor.name}</td>
                  <td data-label="Diagnosis">{r.diagnosis}</td>
                  <td data-label="Medicines">{r.prescription.length || 'None'}</td>
                  <td data-label="Notes" className="notes-cell" title={r.notes}>{r.notes || '-'}</td>
                  <td data-label="Actions"><div className="row-actions"><Link className="btn btn-sm btn-outline" href={`/print/prescription/${r.id}`}>View prescription</Link></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : loading ? <Skeleton /> : <p className="empty-state">No records yet. They appear here after your first completed visit.</p>}
      </div>
    </>
  );
}
