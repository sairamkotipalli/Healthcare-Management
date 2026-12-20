import type { Metadata } from 'next';
import { DoctorDashboard } from './DoctorDashboard';

export const metadata: Metadata = { title: 'Dashboard' };

export default function Page() {
  return <DoctorDashboard />;
}
