import type { Metadata } from 'next';
import { MedicalRecords } from './MedicalRecords';

export const metadata: Metadata = { title: 'Medical records' };

export default function Page() {
  return <MedicalRecords />;
}
