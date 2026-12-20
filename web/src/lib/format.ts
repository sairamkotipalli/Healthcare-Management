/** The server sends "2026-01-31 10:30:00"; Safari only reads the form with a T. */
export const toDate = (value: string) => new Date((value || '').replace(' ', 'T'));

const two = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD in the person's own time zone (toISOString would give the UTC day). */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;

const part = (d: Date, options: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', options);

/** Writes a date like a pattern: EEEE Monday, EEE Mon, d 5, MMMM January, MMM Jan, y 2026, h:mm 9:05, a AM. */
export function formatDate(value: string | Date | undefined, pattern: string): string {
  if (!value) return '-';
  const d = typeof value === 'string' ? toDate(value) : value;
  if (isNaN(d.getTime())) return '-';
  return pattern.replace(/EEEE|EEE|MMMM|MMM|d|y|h:mm|a/g, token => ({
    EEEE: () => part(d, { weekday: 'long' }),
    EEE: () => part(d, { weekday: 'short' }),
    MMMM: () => part(d, { month: 'long' }),
    MMM: () => part(d, { month: 'short' }).slice(0, 3),
    d: () => String(d.getDate()),
    y: () => String(d.getFullYear()),
    'h:mm': () => `${d.getHours() % 12 || 12}:${two(d.getMinutes())}`,
    a: () => (d.getHours() < 12 ? 'AM' : 'PM'),
  })[token]!());
}

export const DAY_AND_TIME = 'EEE, d MMM y, h:mm a';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const wholeRupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const money = (amount = 0) => rupees.format(amount);
export const fee = (amount: number) => wholeRupees.format(amount);

/** "SCHEDULED" to "Scheduled". */
export const titleCase = (text = '') => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
