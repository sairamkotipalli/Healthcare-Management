'use client';
import Link from 'next/link';
import { ColumnChart } from '@/components/ColumnChart';
import { CountTile } from '@/components/CountTile';
import { Skeleton } from '@/components/Skeleton';
import { formatDate, money } from '@/lib/format';
import type { DayCount, Stats } from '@/lib/types';
import { useData } from '@/lib/useData';

/** The administrator's start page: totals, the last 30 days, and results per doctor. */
export function AdminDashboard() {
  const { data: stats, loading } = useData<Stats>('/dashboard/admin');
  const { data: days = [] } = useData<DayCount[]>('/dashboard/admin/daily');

  const sum = (key: 'completed' | 'open' | 'cancelled') => days.reduce((total, d) => total + d[key], 0);
  const states = [
    { key: 'completed', label: 'Completed', count: sum('completed') },
    { key: 'open', label: 'Not completed yet', count: sum('open') },
    { key: 'cancelled', label: 'Cancelled or missed', count: sum('cancelled') },
  ];
  const total = states.reduce((all, s) => all + s.count, 0);
  const columns = days.map((d, i) => ({
    name: formatDate(`${d.date}T00:00`, 'EEE d MMMM'),
    // A date under every column would not fit, so name one a week, counted back from today
    tick: (days.length - 1 - i) % 7 === 0 ? formatDate(`${d.date}T00:00`, 'd MMM') : undefined,
    value: d.completed + d.open + d.cancelled,
    detail: `${d.completed} completed, ${d.cancelled} cancelled or missed`,
  }));

  const revenue = stats?.revenuePerDoctor ?? {};
  const doctors = Object.entries(stats?.appointmentsPerDoctor ?? {})
    .map(([name, visits]) => ({ name, visits, revenue: revenue[name] ?? 0 }))
    .sort((a, b) => b.revenue - a.revenue);
  const highest = Math.max(1, ...doctors.map(d => d.revenue));

  return (
    <div className="admin-dashboard">
      <header className="page-header">
        <div>
          <h1>Hospital overview</h1>
          <p className="page-subtitle">Revenue counts completed appointments.</p>
        </div>
        <Link className="btn btn-outline" href="/admin/appointments">Appointment report</Link>
      </header>

      {!stats && loading && <div className="card"><Skeleton rows={6} /></div>}
      {stats && (
        <>
          <dl className="summary">
            <CountTile label="Revenue" value={money(stats.totalRevenue)} />
            <CountTile label="Appointments" value={stats.totalAppointments ?? 0} href="/admin/appointments" />
            <CountTile label="Patients" value={stats.totalPatients ?? 0} />
            <CountTile label="Doctors" value={stats.totalDoctors ?? 0} />
          </dl>

          <div className="charts">
            <section className="card">
              <div className="card-header"><h2>Appointments per day</h2><span className="muted">Last 30 days</span></div>
              <div className="card-body chart-body">{columns.length > 0 && <ColumnChart label="Appointments per day, last 30 days" unit="appointments" columns={columns} />}</div>
            </section>
            <section className="card">
              <div className="card-header"><h2>By status</h2><span className="muted">Last 30 days</span></div>
              <div className="card-body">
                {total ? (
                  <>
                    <div className="split" aria-hidden="true">
                      {states.filter(s => s.count).map(s => <span key={s.key} className={s.key} style={{ flexGrow: s.count }} title={`${s.label}: ${s.count}`} />)}
                    </div>
                    <dl className="split-list">
                      {states.map(s => (
                        <div key={s.key}>
                          <dt><span className={`key ${s.key}`} />{s.label}</dt>
                          <dd>{s.count} <span className="muted">{Math.round((s.count / total) * 100)}%</span></dd>
                        </div>
                      ))}
                    </dl>
                  </>
                ) : <p className="empty-state">No appointments in this period.</p>}
              </div>
            </section>
          </div>

          <section className="card">
            <div className="card-header"><h2>By doctor</h2><span className="muted">Since the start</span></div>
            <div className="table-container">
              <table className="data-table">
                <thead><tr><th>Doctor</th><th className="number">Appointments</th><th className="bar-cell" aria-hidden="true" /><th className="number">Revenue</th></tr></thead>
                <tbody>
                  {doctors.map(d => (
                    <tr key={d.name}>
                      <td className="cell-main">{d.name}</td>
                      <td className="number">{d.visits}</td>
                      <td className="bar-cell" aria-hidden="true"><span style={{ width: `${(d.revenue / highest) * 100}%` }} /></td>
                      <td className="number">{money(d.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
