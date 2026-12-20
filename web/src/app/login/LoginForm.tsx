'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AuthFrame } from '@/components/AuthFrame';
import { Field } from '@/components/Field';
import { api } from '@/lib/api';
import { safePage, signIn } from '@/lib/session';
import { toast } from '@/lib/toast';
import type { User } from '@/lib/types';

const WHO: Record<string, string> = { PATIENT: 'patients', DOCTOR: 'doctors', RECEPTIONIST: 'reception staff', ADMIN: 'administrators' };

/** Sign-in for every role. Afterwards it opens the page that asked for it, or the role's dashboard. */
export function LoginForm() {
  const query = useSearchParams();
  const role = query.get('role') ?? '';
  const [username, setUsername] = useState(query.get('username') ?? '');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (username.trim().length < 3 || password.length < 6) return;
    setBusy(true);
    try {
      const user = await api<User>('/user/login', { method: 'POST', body: { username: username.trim(), password } });
      toast.success(`Signed in as ${user.username}`);
      signIn(user);      // AuthFrame sees the new user and opens the next page
    } catch {
      setBusy(false);
    }
  }

  return (
    <AuthFrame title="Sign in" intro={WHO[role] ? `For ${WHO[role]}.` : 'Use your HealthCare username and password.'} next={safePage(query.get('returnUrl'))}>
      <div className="card">
        <form className="card-body" onSubmit={submit} noValidate>
          <Field id="login-username" label="Username" autoComplete="username" autoCapitalize="none" value={username} onChange={event => setUsername(event.target.value)}
            error={checked && username.trim().length < 3 && 'Enter your username (at least 3 characters).'} />
          <Field id="login-password" label="Password" error={checked && password.length < 6 && 'Enter your password (at least 6 characters).'}>
            <div className="password">
              <input type={visible ? 'text' : 'password'} className="form-control" id="login-password" autoComplete="current-password"
                aria-invalid={checked && password.length < 6} value={password} onChange={event => setPassword(event.target.value)} />
              <button type="button" className="btn btn-link" aria-pressed={visible} aria-label="Show password" onClick={() => setVisible(!visible)}>{visible ? 'Hide' : 'Show'}</button>
            </div>
          </Field>
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
        </form>
      </div>
      <p className="switch">New here? <Link href={role ? `/register?role=${role}` : '/register'}>Create an account</Link></p>
    </AuthFrame>
  );
}
