'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CountTile } from '@/components/CountTile';
import { Skeleton } from '@/components/Skeleton';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { formatDate, money } from '@/lib/format';
import { toast } from '@/lib/toast';
import type { Payment, Stats } from '@/lib/types';
import { useData } from '@/lib/useData';

/** Reception's start page: key figures and invoices still to be paid. */
export function ReceptionDashboard() {
  const { data: stats } = useData<Stats>('/dashboard/receptionist');
  const { data: invoices = [], loading, reload } = useData<Payment[]>('/payments/unpaid');
  const [paying, setPaying] = useState<number | null>(null);

  async function markPaid(id: number) {
    setPaying(id);
    try {
      await api(`/payments/${id}/pay`, { method: 'POST', body: {} });
      toast.success(`Invoice INV-${id} marked as paid`);
    } catch { /* api() has shown the reason */ }
    await reload();
    setPaying(null);
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Reception</h1>
          <p className="page-subtitle">Appointments and unpaid invoices across the hospital.</p>
        </div>
        <Link className="btn btn-primary" href="/receptionist/appointments">Manage appointments</Link>
      </header>

      <dl className="summary">
        <CountTile label="Waiting for a visit" value={stats?.pendingAppointments ?? 0} />
        <CountTile label="All appointments" value={stats?.totalAppointments ?? 0} href="/receptionist/appointments" />
        <CountTile label="Doctors" value={stats?.totalDoctors ?? 0} />
        <CountTile label="Patients" value={stats?.totalPatients ?? 0} />
      </dl>

      <section className="card">
        <div className="card-header"><h2>Unpaid invoices</h2></div>
        <div className="table-container">
          {invoices.length ? (
            <table className="data-table stack-table">
              <thead>
                <tr><th>Invoice</th><th>Patient</th><th>Visit</th><th>Amount due</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {invoices.map(p => (
                  <tr key={p.id}>
                    <td data-label="Invoice" className="cell-main">INV-{p.id}</td>
                    <td data-label="Patient">{p.appointment?.patient.name ?? '-'}</td>
                    <td data-label="Visit">{formatDate(p.appointment?.appointmentTime, 'd MMM y')}, Dr. {p.doctor?.name}</td>
                    <td data-label="Amount due">{money(p.amount)}</td>
                    <td data-label="Status"><StatusBadge status={p.status} /></td>
                    <td data-label="Actions">
                      <div className="row-actions">
                        <button type="button" className="btn btn-sm btn-outline" disabled={paying === p.id} onClick={() => markPaid(p.id)}>Mark as paid</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : loading ? <Skeleton /> : <p className="empty-state">No unpaid invoices.</p>}
        </div>
      </section>
    </>
  );
}
