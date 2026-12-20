import type { Metadata } from 'next';
import { PatientAppointments } from './PatientAppointments';

export const metadata: Metadata = { title: 'My appointments' };

export default function Page() {
  return <PatientAppointments />;
}
