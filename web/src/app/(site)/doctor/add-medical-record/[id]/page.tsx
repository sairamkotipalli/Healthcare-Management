import type { Metadata } from 'next';
import { RecordForm } from './RecordForm';

export const metadata: Metadata = { title: 'Add medical record' };

export default function Page() {
  return <RecordForm />;
}
