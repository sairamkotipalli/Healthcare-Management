'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { homePage, useUser } from '@/lib/session';
import { Brand } from './Brand';

/** Frame of the sign-in and register pages. They are only for visitors: anyone signed in goes to `next`. */
export function AuthFrame({ title, intro, wide = false, next, children }: { title: string; intro: string; wide?: boolean; next?: string | null; children: ReactNode }) {
  const user = useUser();
  const router = useRouter();
  useEffect(() => { if (user) router.replace(next || homePage(user.role)); }, [user, next, router]);

  return (
    <div className="auth-page">
      <main className={`auth ${wide ? 'wide' : ''}`}>
        <div className="top"><Brand /><Link href="/">Back to home</Link></div>
        <h1>{title}</h1>
        <p className="intro">{intro}</p>
        {children}
      </main>
    </div>
  );
}
