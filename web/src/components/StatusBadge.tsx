import { titleCase } from '@/lib/format';

/** Status of an appointment or invoice, coloured by what it means. */
export function StatusBadge({ status }: { status: string }) {
  const colour = { COMPLETED: 'success', PAID: 'success', CANCELLED: 'danger', FAILED: 'danger', NO_SHOW: 'danger' }[status.toUpperCase()] ?? 'warning';
  return <span className={`badge badge-${colour}`}>{titleCase(status.replace('_', ' '))}</span>;
}
