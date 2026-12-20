import { localDay, toDate } from './format';
import type { Appointment } from './types';

export const FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled or missed' },
] as const;
export type Filter = (typeof FILTERS)[number]['value'];

/** The dashboard counts link to a filtered list, for example /patient/appointments?show=COMPLETED. */
export const filterFrom = (asked: string | null): Filter => FILTERS.find(f => f.value === asked)?.value ?? 'ALL';

export const statusOf = (a: Appointment) => (a.status || '').toUpperCase();
export const isOpen = (a: Appointment) => !['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(statusOf(a));
export const isUpcoming = (a: Appointment) => isOpen(a) && toDate(a.appointmentTime).getTime() > Date.now();

export const hasStarted = (a: Appointment) => toDate(a.appointmentTime).getTime() <= Date.now();
/** A visit can begin on its day, also a little early, and stays possible afterwards. */
export const canStart = (a: Appointment) => isOpen(a) && a.appointmentTime.slice(0, 10) <= localDay();

/** Upcoming first (soonest on top), then everything else, newest first. */
export function sortAppointments(list: Appointment[]): Appointment[] {
  const time = (a: Appointment) => toDate(a.appointmentTime).getTime();
  const upcoming = list.filter(isUpcoming).sort((a, b) => time(a) - time(b));
  const rest = list.filter(a => !isUpcoming(a)).sort((a, b) => time(b) - time(a));
  return [...upcoming, ...rest];
}

export function filterByStatus(list: Appointment[], filter: Filter): Appointment[] {
  if (filter === 'ALL') return list;
  if (filter === 'UPCOMING') return list.filter(isUpcoming);
  if (filter === 'CANCELLED') return list.filter(a => ['CANCELLED', 'NO_SHOW'].includes(statusOf(a)));
  return list.filter(a => statusOf(a) === filter);
}

/** Pickers give "2026-01-31T10:30"; the server expects "2026-01-31 10:30:00". */
export const forServer = (time: string) => `${time.slice(0, 16).replace('T', ' ')}:00`;

function download(name: string, type: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function downloadCsv(list: Appointment[], withFee: boolean): void {
  const cell = (v: unknown) => {
    let s = String(v ?? '');
    // Spreadsheets run text that starts with these characters as a formula
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const head = ['ID', 'Date and time', 'Patient', 'Doctor', 'Specialty', 'Status', 'Notes', ...(withFee ? ['Fee (INR)'] : [])];
  const rows = list.map(a => [
    a.id, a.appointmentTime, a.patient?.name, a.doctor?.name, a.doctor?.specialty, statusOf(a), a.notes, ...(withFee ? [a.fee ?? 0] : []),
  ]);
  // The leading mark makes Excel read the file as UTF-8
  download(`appointments-${localDay()}.csv`, 'text/csv;charset=utf-8', '\uFEFF' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n'));
}

/** Calendar file with a reminder one hour before, for Google, Apple and Outlook calendars. */
export function downloadCalendarFile(a: Appointment): void {
  const two = (n: number) => String(n).padStart(2, '0');
  const stamp = (d: Date) => `${localDay(d).replace(/-/g, '')}T${two(d.getHours())}${two(d.getMinutes())}00`;
  const text = (s: string) => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
  const start = toDate(a.appointmentTime);
  download(`appointment-${a.id}.ics`, 'text/calendar;charset=utf-8', [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HealthCare//Appointments//EN',
    'BEGIN:VEVENT',
    `UID:healthcare-appointment-${a.id}`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + 30 * 60000))}`,
    `SUMMARY:${text('Appointment with Dr. ' + a.doctor.name)}`,
    `DESCRIPTION:${text(a.doctor.specialty || '')}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Appointment reminder', 'TRIGGER:-PT1H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n'));
}
