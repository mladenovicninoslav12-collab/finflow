'use client';

import { useState, type FormEvent } from 'react';
import { Globe, Lock, Mail, TrendingUp } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Locale } from '@/lib/types';

interface AuthPanelProps {
  locale: Locale;
  onToggleLocale: () => void;
}

const authText = {
  sr: {
    subtitle: 'Prijavi se da pristupiš svojim finansijama sa bilo kog uređaja.',
    loginTab: 'Prijava',
    registerTab: 'Registracija',
    email: 'Email adresa',
    password: 'Lozinka',
    passwordHint: 'Najmanje 6 karaktera',
    loginBtn: 'Prijavi se',
    registerBtn: 'Napravi nalog',
    resetBtn: 'Pošalji link za reset lozinke',
    forgotLink: 'Zaboravljena lozinka?',
    backToLogin: 'Nazad na prijavu',
    loading: 'Učitavanje...',
    checkEmail:
      'Nalog je napravljen! Proveri svoj email i potvrdi registraciju, pa se prijavi.',
    resetSent:
      'Poslali smo ti link za resetovanje lozinke na unetu email adresu.',
    missingConfig:
      'Supabase ključevi nisu podešeni (.env.local ili Vercel Environment Variables).',
    genericError: 'Došlo je do greške. Proveri podatke i pokušaj ponovo.',
  },
  en: {
    subtitle: 'Sign in to access your finances from any device.',
    loginTab: 'Sign in',
    registerTab: 'Sign up',
    email: 'Email address',
    password: 'Password',
    passwordHint: 'At least 6 characters',
    loginBtn: 'Sign in',
    registerBtn: 'Create account',
    resetBtn: 'Send password reset link',
    forgotLink: 'Forgot password?',
    backToLogin: 'Back to sign in',
    loading: 'Loading...',
    checkEmail:
      'Account created! Check your email to confirm your address, then sign in.',
    resetSent: 'We sent a password reset link to your email address.',
    missingConfig:
      'Supabase keys are not configured (.env.local or Vercel Environment Variables).',
    genericError: 'Something went wrong. Check your credentials and try again.',
  },
} as const;

export function AuthPanel({ locale, onToggleLocale }: AuthPanelProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const t = authText[locale];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabase) {
      setError(t.missingConfig);
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) setError(signInError.message);
      } else if (mode === 'register') {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpError) {
          setError(signUpError.message);
        } else {
          setMessage(t.checkEmail);
          setMode('login');
          setPassword('');
        }
      } else {
        const { error: resetError } =
          await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: window.location.origin,
          });
        if (resetError) {
          setError(resetError.message);
        } else {
          setMessage(t.resetSent);
        }
      }
    } catch {
      setError(t.genericError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-4 py-10 text-zinc-100">
      <div className="mb-4 flex w-full max-w-md justify-end">
        <button
          type="button"
          onClick={onToggleLocale}
          className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700"
        >
          <Globe className="h-3.5 w-3.5 text-emerald-400" />
          {locale === 'sr' ? 'SR → EN' : 'EN → SR'}
        </button>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-7 backdrop-blur">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              FinFlow
            </h1>
            <p className="text-xs text-zinc-400">{t.subtitle}</p>
          </div>
        </div>

        {mode !== 'reset' && (
          <div className="mb-5 grid grid-cols-2 gap-2 rounded-xl bg-zinc-950 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-medium transition ${
                mode === 'login'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {t.loginTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-medium transition ${
                mode === 'register'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {t.registerTab}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-zinc-400">
              {t.email}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ime@gmail.com"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-emerald-500"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                {t.password}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.passwordHint}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {error}
            </p>
          )}

          {message && (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {loading
              ? t.loading
              : mode === 'login'
                ? t.loginBtn
                : mode === 'register'
                  ? t.registerBtn
                  : t.resetBtn}
          </button>

          <div className="text-center">
            {mode === 'login' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError(null);
                  setMessage(null);
                }}
                className="text-xs text-zinc-400 transition hover:text-emerald-400"
              >
                {t.forgotLink}
              </button>
            ) : mode === 'reset' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setMessage(null);
                }}
                className="text-xs text-zinc-400 transition hover:text-emerald-400"
              >
                {t.backToLogin}
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
