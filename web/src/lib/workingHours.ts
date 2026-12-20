import type { Doctor, WorkingHours } from './types';

/** Week order as the server stores it. */
export const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

export const VISIT_MINUTES = 30;      // same value as in WorkingHours.java

const two = (n: number) => String(n).padStart(2, '0');
export const toMinutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3, 5));
export const toClock = (minutes: number) => `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;

/** "13:30" to "1:30 PM". */
export function clockLabel(clock: string): string {
  const hour = Number(clock.slice(0, 2));
  return `${hour % 12 || 12}:${clock.slice(3, 5)} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** Start times of visits that fit between two times. */
export function steps(from: string, to: string): string[] {
  const list: string[] = [];
  for (let m = toMinutes(from); m + VISIT_MINUTES <= toMinutes(to); m += VISIT_MINUTES) list.push(toClock(m));
  return list;
}

const short = (day: string) => day.charAt(0) + day.slice(1, 3).toLowerCase();

/** "Mon to Fri, 9:00 AM to 5:00 PM". Three or more days in a row are joined. */
export function describeHours(hours: WorkingHours): string {
  const places = hours.days.map(d => DAYS.indexOf(d)).sort((a, b) => a - b);
  const runs: number[][] = [];
  for (const place of places) {
    const last = runs[runs.length - 1];
    if (last && place === last[last.length - 1] + 1) last.push(place);
    else runs.push([place]);
  }
  const days = runs.map(r => (r.length > 2 ? `${short(DAYS[r[0]])} to ${short(DAYS[r[r.length - 1]])}` : r.map(i => short(DAYS[i])).join(', ')));
  return `${places.length === 7 ? 'Every day' : days.join(', ')}, ${clockLabel(hours.start)} to ${clockLabel(hours.end)}`;
}

/** The day of a "YYYY-MM-DD" date. Noon avoids a change of day through time zones. */
export const worksOn = (hours: WorkingHours, date: string) => hours.days.includes(DAYS[(new Date(`${date}T12:00`).getDay() + 6) % 7]);

/** Why this doctor cannot be booked at all, or null. The server applies the same rule. */
export function closedReason(doctor: Doctor): string | null {
  if (doctor.availability === 'UNAVAILABLE') return 'Not accepting visits';
  if (!doctor.workingHours) return 'No working hours yet';
  return null;
}
