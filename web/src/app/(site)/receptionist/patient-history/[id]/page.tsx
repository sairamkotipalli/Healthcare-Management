import type { Metadata } from 'next';
import { PatientHistory } from '@/components/PatientHistory';

export const metadata: Metadata = { title: 'Patient history' };

export default function Page() {
  return <PatientHistory role="receptionist" />;
}
