import type { Metadata } from 'next';
import { ReceptionDashboard } from './ReceptionDashboard';

export const metadata: Metadata = { title: 'Reception' };

export default function Page() {
  return <ReceptionDashboard />;
}
