import type { Metadata } from 'next';
import { AdminDashboard } from './AdminDashboard';

export const metadata: Metadata = { title: 'Hospital overview' };

export default function Page() {
  return <AdminDashboard />;
}
