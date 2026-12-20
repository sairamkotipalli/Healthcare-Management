import type { Metadata } from 'next';
import { Prescription } from './Prescription';

export const metadata: Metadata = { title: 'Prescription' };

export default function Page() {
  return <Prescription />;
}
