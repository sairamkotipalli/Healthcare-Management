'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AuthFrame } from '@/components/AuthFrame';
import { Field } from '@/components/Field';
import { api } from '@/lib/api';
import { toast } from '@/lib/toast';

const ROLES = [
  { value: 'PATIENT', label: 'Patient', text: 'Book visits, see records', path: '/patient/register' },
  { value: 'DOCTOR', label: 'Doctor', text: 'See schedule, write records', path: '/doctor/register' },
  { value: 'RECEPTIONIST', label: 'Receptionist', text: 'Book and move appointments', path: '/receptionist/register' },
];

const SPECIALTIES = ['Cardiology', 'Dermatology', 'Endocrinology', 'Gastroenterology', 'General Medicine', 'Neurology', 'Oncology',
  'Ophthalmology', 'Orthopedics', 'Pediatrics', 'Psychiatry', 'Radiology', 'Surgery', 'Urology'];

const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: /.{8,}/ },
  { label: 'An uppercase and a lowercase letter', test: /(?=.*[a-z])(?=.*[A-Z])/ },
  { label: 'A number', test: /\d/ },
  { label: 'A symbol: @ $ ! % * ? &', test: /[@$!%*?&]/ },
];

const EMPTY = { name: '', username: '', email: '', phone: '', password: '', address: '', specialty: '', availability: '' };
type Name = keyof typeof EMPTY;

/** Sign-up for patients, doctors and reception staff. Administrators are created by the server. */
export function RegisterForm() {
  const router = useRouter();
  const asked = useSearchParams().get('role');
  const [role, setRole] = useState(ROLES.find(r => r.value === asked) ?? ROLES[0]);
  const [values, setValues] = useState(EMPTY);
  const [left, setLeft] = useState<Partial<Record<Name, boolean>>>({});     // fields the person has been in
  const [busy, setBusy] = useState(false);

  const needs: Partial<Record<Name, string | false>> = {
    name: !/^[A-Za-z ]*[A-Za-z][A-Za-z ]*$/.test(values.name) && 'Enter your name using letters and spaces.',
    username: !/^.{3,50}$/.test(values.username.trim()) && 'Choose a username of 3 to 50 characters.',
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()) && 'Enter a valid email address.',
    phone: !/^\d{10}$/.test(values.phone) && 'Enter a 10-digit phone number.',
    password: PASSWORD_RULES.some(r => !r.test.test(values.password)) && 'The password does not meet every rule yet.',
    ...(role.value === 'PATIENT' && { address: !values.address.trim() && 'Enter your address.' }),
    ...(role.value === 'DOCTOR' && {
      specialty: !values.specialty && 'Select your specialty.',
      availability: !values.availability.trim() && 'Enter your working hours.',
    }),
  };

  const set = (name: Name, value: string) => setValues(all => ({ ...all, [name]: value }));
  const field = (name: Name) => ({
    id: `reg-${name}`,
    required: true,
    value: values[name],
    error: left[name] && needs[name],
    onBlur: () => setLeft(all => ({ ...all, [name]: true })),
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLeft(Object.fromEntries(Object.keys(EMPTY).map(name => [name, true])));
    const gap = Object.entries(needs).find(([, problem]) => problem);
    if (gap) return document.getElementById(`reg-${gap[0]}`)?.focus();

    setBusy(true);
    const { address, specialty, availability, ...shared } = values;
    const details = { ...shared, username: shared.username.trim(), email: shared.email.trim() };
    try {
      await api(role.path, { method: 'POST', body: { ...details, ...(role.value === 'PATIENT' && { address }), ...(role.value === 'DOCTOR' && { specialty, availability }) } });
      toast.success('Account created. You can sign in now.');
      router.push(`/login?username=${encodeURIComponent(details.username)}`);
    } catch {
      setBusy(false);
    }
  }

  return (
    <AuthFrame title="Create an account" intro="Choose the kind of account first. All fields are required." wide>
      <div className="roles" role="group" aria-label="Account type">
        {ROLES.map(r => (
          <button key={r.value} type="button" className={`role ${r === role ? 'selected' : ''}`} aria-pressed={r === role} onClick={() => setRole(r)}>
            <strong>{r.label}</strong><span>{r.text}</span>
          </button>
        ))}
      </div>

      <div className="card">
        <form className="card-body" onSubmit={submit} noValidate>
          <div className="form-grid">
            {/* Characters that can never be valid in a name or phone number are dropped while typing */}
            <Field {...field('name')} label="Full name" autoComplete="name" onChange={event => set('name', event.target.value.replace(/[^A-Za-z ]/g, ''))} />
            <Field {...field('username')} label="Username" autoComplete="username" autoCapitalize="none" onChange={event => set('username', event.target.value)} />
            <Field {...field('email')} label="Email" type="email" autoComplete="email" onChange={event => set('email', event.target.value)} />
            <Field {...field('phone')} label="Phone" type="tel" inputMode="numeric" autoComplete="tel-national" onChange={event => set('phone', event.target.value.replace(/\D/g, '').slice(0, 10))} />
            <div>
              <Field {...field('password')} label="Password" type="password" autoComplete="new-password" onChange={event => set('password', event.target.value)} />
              <ul className="password-rules">{PASSWORD_RULES.map(r => <li key={r.label} className={r.test.test(values.password) ? 'met' : ''}>{r.label}</li>)}</ul>
            </div>
            {role.value === 'PATIENT' && <Field {...field('address')} label="Address" autoComplete="street-address" onChange={event => set('address', event.target.value)} />}
            {role.value === 'DOCTOR' && (
              <>
                <Field id="reg-specialty" label="Specialty" required error={left.specialty && needs.specialty}>
                  <select className="form-control" id="reg-specialty" aria-invalid={!!(left.specialty && needs.specialty)} value={values.specialty}
                    onBlur={() => setLeft(all => ({ ...all, specialty: true }))} onChange={event => set('specialty', event.target.value)}>
                    <option value="">Select a specialty</option>
                    {SPECIALTIES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field {...field('availability')} label="Working hours" placeholder="Mon-Fri, 9 AM to 5 PM" onChange={event => set('availability', event.target.value)} />
              </>
            )}
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Creating account...' : 'Create account'}</button>
          </div>
        </form>
      </div>
      <p className="switch">Already registered? <Link href="/login">Sign in</Link></p>
    </AuthFrame>
  );
}
