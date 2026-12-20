import type { Metadata } from 'next';
import { PatientDashboard } from './PatientDashboard';

export const metadata: Metadata = { title: 'Dashboard' };

export default function Page() {
  return <PatientDashboard />;
}
