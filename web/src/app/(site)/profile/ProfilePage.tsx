'use client';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { photoPath } from '@/components/Avatar';
import { Field } from '@/components/Field';
import { USUAL_HOURS, WorkingHoursPicker } from '@/components/WorkingHoursPicker';
import { Skeleton } from '@/components/Skeleton';
import { api } from '@/lib/api';
import { titleCase } from '@/lib/format';
import { ownPhoto } from '@/lib/session';
import { SPECIALTIES } from '@/lib/specialties';
import { useStore } from '@/lib/store';
import { toast } from '@/lib/toast';
import type { Profile } from '@/lib/types';
import { useData } from '@/lib/useData';

const SIDE = 320;

/** Cuts the picture to a square before sending it. A phone photo is several megabytes, which would make every list that shows it slow. */
async function shrink(file: File): Promise<File> {
  const picture = await createImageBitmap(file);
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';   // JPEG has no transparency
  context.fillRect(0, 0, SIDE, SIDE);
  context.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
  const blob = await new Promise<Blob>((done, fail) => canvas.toBlob(b => (b ? done(b) : fail(new Error('empty'))), 'image/jpeg', 0.85));
  return new File([blob], 'picture.jpg', { type: 'image/jpeg' });
}

/** Own details and picture. */
export function ProfilePage() {
  const { data: profile, loading, setData } = useData<Profile>('/profiles/my-profile', { every: 3_600_000 });
  return (
    <div className="profile-page">
      <header className="page-header"><h1>Profile</h1></header>
      {profile ? (
        <div className="profile">
          <PictureCard profile={profile} />
          <DetailsForm profile={profile} onSaved={setData} />
        </div>
      ) : loading && <div className="card"><Skeleton /></div>}
    </div>
  );
}

function PictureCard({ profile }: { profile: Profile }) {
  const photo = photoPath(useStore(ownPhoto, null) ?? profile.profileImageUrl);
  const [busy, setBusy] = useState(false);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';      // so choosing the same file again works
    if (!file) return;
    setBusy(true);
    const small = await shrink(file).catch(() => null);
    if (small) {
      const body = new FormData();
      body.append('file', small);
      try {
        const { url } = await api<{ url: string }>('/profiles/image', { method: 'POST', body });
        ownPhoto.set(url);
        toast.success('Picture updated');
      } catch { /* api() has shown the reason */ }
    } else {
      toast.error('That file could not be read as a picture. Please choose a JPG or PNG.');
    }
    setBusy(false);
  }

  return (
    <section className="card card-body photo-card" aria-label="Profile picture">
      {photo ? <img src={photo} alt="Your profile picture" className="photo" /> : <span className="photo" aria-hidden="true">{(profile.name || '?').charAt(0).toUpperCase()}</span>}
      <div>
        <h2>{profile.name}</h2>
        <p className="muted">{titleCase(profile.role)}</p>
        <label className={`btn btn-sm btn-outline ${busy ? 'disabled' : ''}`}>
          <input type="file" className="sr-only" accept="image/*" disabled={busy} onChange={upload} />
          {busy ? 'Uploading...' : 'Change picture'}
        </label>
      </div>
    </section>
  );
}

function DetailsForm({ profile, onSaved }: { profile: Profile; onSaved: (profile: Profile) => void }) {
  const [values, setValues] = useState({
    name: profile.name ?? '', email: profile.email ?? '', phone: profile.phone ?? '', specialty: profile.specialty ?? '',
    consultationFee: String(profile.consultationFee ?? ''), age: String(profile.age ?? ''), address: profile.address ?? '',
  });
  const [hours, setHours] = useState(profile.workingHours ?? USUAL_HOURS);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const badName = !values.name.trim();
  const badEmail = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim());

  const input = (name: keyof typeof values) => ({
    id: `pf-${name}`,
    value: values[name],
    onChange: (event: ChangeEvent<HTMLInputElement>) => setValues(all => ({ ...all, [name]: event.target.value })),
  });

  async function save(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (badName || badEmail) return;
    if (profile.role === 'DOCTOR' && !hours.days.length) return document.getElementById('pf-hours')?.focus();
    setBusy(true);
    const { age, consultationFee, specialty, address, ...shared } = values;
    const changes = {
      ...shared,
      ...(profile.role === 'DOCTOR' && { specialty, workingHours: hours, consultationFee: consultationFee === '' ? undefined : Number(consultationFee) }),
      ...(profile.role === 'PATIENT' && { address, age: age === '' ? undefined : Number(age) }),
    };
    try {
      await api('/profiles/my-profile', { method: 'PUT', body: changes });
      onSaved({ ...profile, ...changes });
      toast.success('Profile saved');
    } catch { /* api() has shown the reason */ }
    setBusy(false);
  }

  return (
    <form className="card card-body" onSubmit={save} noValidate>
      <div className="form-grid">
        <Field {...input('name')} label="Full name" autoComplete="name" error={checked && badName && 'Enter your name.'} />
        <Field {...input('email')} label="Email" type="email" autoComplete="email" error={checked && badEmail && 'Enter a valid email address.'} />
        <Field {...input('phone')} label="Phone" type="tel" autoComplete="tel" />
        {profile.role === 'DOCTOR' && (
          <>
            <Field id="pf-specialty" label="Specialty">
              <select className="form-control" id="pf-specialty" value={values.specialty} onChange={event => setValues(all => ({ ...all, specialty: event.target.value }))}>
                {/* Keeps a specialty that was entered before this list existed */}
                {!SPECIALTIES.includes(values.specialty) && <option>{values.specialty}</option>}
                {SPECIALTIES.map(s => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field {...input('consultationFee')} label="Consultation fee (₹)" type="number" min="0" />
          </>
        )}
        {profile.role === 'PATIENT' && <><Field {...input('age')} label="Age" type="number" min="0" /><Field {...input('address')} label="Address" autoComplete="street-address" /></>}
      </div>
      {profile.role === 'DOCTOR' && <WorkingHoursPicker id="pf-hours" value={hours} onChange={setHours} hint="New bookings follow these hours. Visits that are already booked stay as they are." />}
      <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button></div>
    </form>
  );
}
