import type { Metadata } from 'next';
import { AppointmentReport } from './AppointmentReport';

export const metadata: Metadata = { title: 'Appointment report' };

export default function Page() {
  return <AppointmentReport />;
}
