import type { Metadata } from 'next';
import { ReceptionAppointments } from './ReceptionAppointments';

export const metadata: Metadata = { title: 'Appointments' };

export default function Page() {
  return <ReceptionAppointments />;
}
