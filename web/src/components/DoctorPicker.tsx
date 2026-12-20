import { fee } from '@/lib/format';
import type { Doctor } from '@/lib/types';
import { closedReason, describeHours } from '@/lib/workingHours';
import { Avatar } from './Avatar';
import { PickList } from './PickList';

/** Choose a doctor by picture, specialty, hours and fee. Doctors who take no visits are shown, but cannot be chosen. */
export function DoctorPicker({ doctors, value, onChange }: { doctors: Doctor[]; value: number | null; onChange: (id: number) => void }) {
  return (
    <PickList items={doctors} value={value} onChange={onChange} label="Doctor" placeholder="Find a doctor by name or specialty"
      text={d => `${d.name} ${d.specialty}`} blocked={d => !!closedReason(d)}>
      {d => (
        <>
          <Avatar name={d.name} photo={d.photoUrl} />
          <span className="who">
            <strong>Dr. {d.name}</strong>
            <span className="muted">{d.specialty}</span>
            <span className="muted">{closedReason(d) ?? describeHours(d.workingHours!)}</span>
          </span>
          {!!d.consultationFee && <span className="side">{fee(d.consultationFee)}</span>}
        </>
      )}
    </PickList>
  );
}
