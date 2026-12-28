'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Calendar,
  Download,
  Globe,
  Lock,
  LogOut,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { AuthPanel } from '@/components/AuthPanel';
import {
  ExpenseChart,
  type CategorySlice,
  type MonthlyPoint,
} from '@/components/ExpenseChart';
import { SummaryCards } from '@/components/SummaryCards';
import { TransactionForm } from '@/components/TransactionForm';
import { TransactionList } from '@/components/TransactionList';
import { exportTransactionsToCsv } from '@/lib/exportCsv';
import {
  CATEGORY_META,
  convertCurrency,
  DEFAULT_RATES_PER_EUR,
} from '@/lib/formatters';
import { getDictionary } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import type {
  CategoryId,
  Currency,
  Locale,
  Transaction,
  TransactionType,
} from '@/lib/types';

const LOCALE_KEY = 'finflow_locale_v1';
const CURRENCY_KEY = 'finflow_currency_v1';

const SR_MONTHS_LONG = [
  'Januar',
  'Februar',
  'Mart',
  'April',
  'Maj',
  'Jun',
  'Jul',
  'Avgust',
  'Septembar',
  'Oktobar',
  'Novembar',
  'Decembar',
];

const SR_MONTHS_SHORT = [
  'jan',
  'feb',
  'mar',
  'apr',
  'maj',
  'jun',
  'jul',
  'avg',
  'sep',
  'okt',
  'nov',
  'dec',
];

interface DbTransactionRow {
  id: string;
  title: string;
  amount: number | string;
  currency: Currency;
  type: TransactionType;
  category: CategoryId;
  date: string;
  note: string | null;
}

interface RatesApiResponse {
  rates: Record<Currency, number>;
  source: 'live' | 'fallback';
}

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoverySuccess, setRecoverySuccess] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [locale, setLocale] = useState<Locale>('sr');
  const [currency, setCurrency] = useState<Currency>('RSD');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');
  const [prefsLoaded, setPrefsLoaded] = useState(false);
  const [rates, setRates] = useState<Record<Currency, number>>(
    DEFAULT_RATES_PER_EUR
  );
  const [rateSource, setRateSource] = useState<'live' | 'fallback'>('fallback');

  useEffect(() => {
    try {
      const savedLocale = localStorage.getItem(LOCALE_KEY) as Locale | null;
      if (savedLocale === 'sr' || savedLocale === 'en') setLocale(savedLocale);
      const savedCurrency = localStorage.getItem(
        CURRENCY_KEY
      ) as Currency | null;
      if (
        savedCurrency === 'RSD' ||
        savedCurrency === 'EUR' ||
        savedCurrency === 'USD'
      ) {
        setCurrency(savedCurrency);
      }
    } catch {
      // ignoriši grešku čitanja localStorage
    } finally {
      setPrefsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!prefsLoaded) return;
    localStorage.setItem(LOCALE_KEY, locale);
  }, [locale, prefsLoaded]);

  useEffect(() => {
    if (!prefsLoaded) return;
    localStorage.setItem(CURRENCY_KEY, currency);
  }, [currency, prefsLoaded]);

  // Povuci kurs uživo sa naše Next.js API rute
  useEffect(() => {
    fetch('/api/rates')
      .then((res) => {
        if (!res.ok) throw new Error('Rates API error');
        return res.json();
      })
      .then((data: RatesApiResponse) => {
        if (data?.rates?.RSD && data?.rates?.USD) {
          setRates(data.rates);
          setRateSource(data.source === 'live' ? 'live' : 'fallback');
        }
      })
      .catch(() => {
        // ostajemo na DEFAULT_RATES_PER_EUR
      });
  }, []);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.location.hash.includes('type=recovery')
    ) {
      setIsPasswordRecovery(true);
    }

    if (!supabase) {
      setAuthReady(true);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setRecoveryError(null);
        setRecoverySuccess(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadTransactions = useCallback(async (currentUser: User) => {
    if (!supabase) return;
    setLoadingData(true);
    setDbError(null);
    const { data, error } = await supabase
      .from('transactions')
      .select('id, title, amount, currency, type, category, date, note')
      .eq('user_id', currentUser.id)
      .order('date', { ascending: false });

    if (error) {
      setDbError(error.message);
    } else if (data) {
      const mapped: Transaction[] = (data as DbTransactionRow[]).map((row) => ({
        id: row.id,
        title: row.title,
        amount: Number(row.amount),
        currency: row.currency,
        type: row.type,
        category: row.category,
        date: row.date,
        note: row.note ?? undefined,
      }));
      setTransactions(mapped);
    }
    setLoadingData(false);
  }, []);

  useEffect(() => {
    if (user) {
      loadTransactions(user);
    } else {
      setTransactions([]);
      setSelectedPeriod('all');
    }
  }, [user, loadTransactions]);

  const t = getDictionary(locale);

  // Dostupne godine i meseci iz postojećih transakcija (najnoviji prvi)
  const { availableYears, availableMonths } = useMemo(() => {
    const yearSet = new Set<string>();
    const monthSet = new Set<string>();

    for (const tx of transactions) {
      if (tx.date && tx.date.length >= 7) {
        yearSet.add(tx.date.slice(0, 4));
        monthSet.add(tx.date.slice(0, 7));
      }
    }

    return {
      availableYears: Array.from(yearSet).sort((a, b) => b.localeCompare(a)),
      availableMonths: Array.from(monthSet).sort((a, b) => b.localeCompare(a)),
    };
  }, [transactions]);

  // Ako se obriše poslednji unos u izabranom periodu, vrati na "Svi periodi"
  useEffect(() => {
    if (selectedPeriod === 'all') return;
    const stillExists =
      selectedPeriod.length === 4
        ? availableYears.includes(selectedPeriod)
        : availableMonths.includes(selectedPeriod);
    if (!stillExists) {
      setSelectedPeriod('all');
    }
  }, [selectedPeriod, availableYears, availableMonths]);

  // Transakcije za izabrani period (kartice, kružni grafikon, tabela, CSV)
  const filteredTransactions = useMemo(() => {
    if (selectedPeriod === 'all') return transactions;
    if (selectedPeriod.length === 4) {
      return transactions.filter((tx) =>
        tx.date.startsWith(`${selectedPeriod}-`)
      );
    }
    return transactions.filter((tx) => tx.date.startsWith(selectedPeriod));
  }, [transactions, selectedPeriod]);

  // Transakcije za stubičasti grafikon (kad je izabran mesec, prikazuje celu tu godinu radi poređenja)
  const monthlyChartTransactions = useMemo(() => {
    if (selectedPeriod === 'all') return transactions;
    const year = selectedPeriod.slice(0, 4);
    return transactions.filter((tx) => tx.date.startsWith(`${year}-`));
  }, [transactions, selectedPeriod]);

  const { balance, income, expense, savingsRate, categoryData } = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    const categoryMap = new Map<string, number>();

    for (const tx of filteredTransactions) {
      const converted = convertCurrency(
        tx.amount,
        tx.currency,
        currency,
        rates
      );

      if (tx.type === 'income') {
        totalIncome += converted;
      } else {
        totalExpense += converted;
        categoryMap.set(
          tx.category,
          (categoryMap.get(tx.category) ?? 0) + converted
        );
      }
    }

    const netBalance = totalIncome - totalExpense;
    const rate = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0;

    const sortedCategories: CategorySlice[] = Array.from(categoryMap.entries())
      .map(([catId, value]) => ({
        name: t.categories[catId as keyof typeof t.categories],
        value: Math.round(value),
        color: CATEGORY_META[catId as keyof typeof CATEGORY_META].color,
      }))
      .sort((a, b) => b.value - a.value);

    return {
      balance: netBalance,
      income: totalIncome,
      expense: totalExpense,
      savingsRate: rate,
      categoryData: sortedCategories,
    };
  }, [filteredTransactions, currency, t, rates]);

  const monthlyData = useMemo(() => {
    const monthlyMap = new Map<string, { income: number; expense: number }>();

    for (const tx of monthlyChartTransactions) {
      const converted = convertCurrency(
        tx.amount,
        tx.currency,
        currency,
        rates
      );
      const monthKey = tx.date.slice(0, 7);
      const monthEntry = monthlyMap.get(monthKey) ?? {
        income: 0,
        expense: 0,
      };

      if (tx.type === 'income') {
        monthEntry.income += converted;
      } else {
        monthEntry.expense += converted;
      }
      monthlyMap.set(monthKey, monthEntry);
    }

    const sortedMonths: MonthlyPoint[] = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, values]) => {
        const [y, m] = key.split('-').map(Number);
        const label =
          locale === 'sr'
            ? `${SR_MONTHS_SHORT[m - 1] ?? m} ${String(y).slice(-2)}.`
            : new Intl.DateTimeFormat('en-US', {
                month: 'short',
                year: '2-digit',
              }).format(new Date(y, m - 1, 1));
        return {
          month: label,
          income: Math.round(values.income),
          expense: Math.round(values.expense),
        };
      });

    return sortedMonths;
  }, [monthlyChartTransactions, currency, locale, rates]);

  function formatMonthOption(monthKey: string): string {
    const [y, m] = monthKey.split('-').map(Number);
    if (locale === 'sr') {
      return `${SR_MONTHS_LONG[m - 1] ?? m} ${y}.`;
    }
    const label = new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(y, m - 1, 1));
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  async function handleUpdatePassword(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setRecoveryError(null);

    if (newPassword.length < 6) {
      setRecoveryError(
        locale === 'sr'
          ? 'Nova lozinka mora imati najmanje 6 karaktera.'
          : 'New password must be at least 6 characters.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setRecoveryError(
        locale === 'sr'
          ? 'Lozinke se ne poklapaju.'
          : 'Passwords do not match.'
      );
      return;
    }

    setRecoveryLoading(true);
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setRecoveryLoading(false);

    if (error) {
      setRecoveryError(error.message);
      return;
    }

    setRecoverySuccess(true);
    setNewPassword('');
    setConfirmPassword('');
    if (typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    setTimeout(() => {
      setIsPasswordRecovery(false);
      setRecoverySuccess(false);
    }, 1500);
  }

  async function handleAdd(tx: Transaction) {
    if (!supabase || !user) return;
    setDbError(null);

    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        title: tx.title,
        amount: tx.amount,
        currency: tx.currency,
        type: tx.type,
        category: tx.category,
        date: tx.date,
        note: tx.note ?? null,
      })
      .select('id, title, amount, currency, type, category, date, note')
      .single();

    if (error) {
      setDbError(error.message);
      return;
    }

    if (data) {
      const row = data as DbTransactionRow;
      setTransactions((prev) => [
        {
          id: row.id,
          title: row.title,
          amount: Number(row.amount),
          currency: row.currency,
          type: row.type,
          category: row.category,
          date: row.date,
          note: row.note ?? undefined,
        },
        ...prev,
      ]);
    }
  }

  async function handleDelete(id: string) {
    if (!supabase || !user) return;
    setDbError(null);

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      setDbError(error.message);
      return;
    }

    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  }

  async function handleClearAll() {
    if (!supabase || !user || transactions.length === 0) return;
    if (!window.confirm(t.actions.confirmClear)) return;

    setDbError(null);
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('user_id', user.id);

    if (error) {
      setDbError(error.message);
      return;
    }

    setTransactions([]);
    setSelectedPeriod('all');
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-400">
        {locale === 'sr' ? 'Učitavanje...' : 'Loading...'}
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPanel
        locale={locale}
        onToggleLocale={() => setLocale((prev) => (prev === 'sr' ? 'en' : 'sr'))}
      />
    );
  }

  if (isPasswordRecovery) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-zinc-100">
        <div className="w-full max-w-md">
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              onClick={() => setLocale((prev) => (prev === 'sr' ? 'en' : 'sr'))}
              className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-400" />
              {locale === 'sr' ? 'SR → EN' : 'EN → SR'}
            </button>
          </div>

          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white">
                  {locale === 'sr'
                    ? 'Postavi novu lozinku'
                    : 'Set a new password'}
                </h1>
                <p className="text-xs text-zinc-400">{user.email}</p>
              </div>
            </div>

            <form onSubmit={handleUpdatePassword} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  {locale === 'sr' ? 'Nova lozinka' : 'New password'}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={
                      locale === 'sr'
                        ? 'Najmanje 6 karaktera'
                        : 'At least 6 characters'
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-zinc-400">
                  {locale === 'sr'
                    ? 'Potvrdi novu lozinku'
                    : 'Confirm new password'}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={
                      locale === 'sr'
                        ? 'Ponovi novu lozinku'
                        : 'Repeat new password'
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-emerald-500"
                  />
                </div>
              </div>

              {recoveryError && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
                  {recoveryError}
                </p>
              )}

              {recoverySuccess && (
                <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                  {locale === 'sr'
                    ? 'Lozinka je uspešno promenjena! Ulazim u aplikaciju...'
                    : 'Password updated! Opening dashboard...'}
                </p>
              )}

              <button
                type="submit"
                disabled={recoveryLoading || recoverySuccess}
                className="mt-1 w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {recoveryLoading
                  ? locale === 'sr'
                    ? 'Čuvanje...'
                    : 'Saving...'
                  : locale === 'sr'
                    ? 'Sačuvaj novu lozinku'
                    : 'Save new password'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPasswordRecovery(false);
                  if (typeof window !== 'undefined' && window.location.hash) {
                    window.history.replaceState(
                      null,
                      '',
                      window.location.pathname
                    );
                  }
                }}
                className="w-full rounded-xl py-2 text-xs text-zinc-400 transition hover:text-zinc-200"
              >
                {locale === 'sr' ? 'Odustani i nastavi' : 'Cancel and continue'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-col gap-4 border-b border-zinc-800/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                {t.appName}
              </h1>
              <p className="text-xs text-zinc-400">
                {user.email} · 1 EUR = {rates.RSD.toFixed(2)} RSD{' '}
                <span
                  className={
                    rateSource === 'live' ? 'text-emerald-400' : 'text-zinc-500'
                  }
                >
                  (
                  {rateSource === 'live'
                    ? locale === 'sr'
                      ? 'uživo'
                      : 'live'
                    : 'offline'}
                  )
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5 text-emerald-400" />
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                aria-label={
                  locale === 'sr' ? 'Filter po periodu' : 'Filter by period'
                }
                className="bg-zinc-900 text-xs font-medium text-zinc-200 focus:outline-none"
              >
                <option value="all">
                  {locale === 'sr' ? 'Svi periodi' : 'All periods'}
                </option>
                {availableYears.length > 0 && (
                  <optgroup label={locale === 'sr' ? 'Godine' : 'Years'}>
                    {availableYears.map((year) => (
                      <option key={year} value={year}>
                        {locale === 'sr' ? `Cela ${year}.` : `Full ${year}`}
                      </option>
                    ))}
                  </optgroup>
                )}
                {availableMonths.length > 0 && (
                  <optgroup label={locale === 'sr' ? 'Meseci' : 'Months'}>
                    {availableMonths.map((monthKey) => (
                      <option key={monthKey} value={monthKey}>
                        {formatMonthOption(monthKey)}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div className="flex rounded-xl border border-zinc-800 bg-zinc-900 p-1 text-xs">
              {(['RSD', 'EUR', 'USD'] as Currency[]).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setCurrency(cur)}
                  className={`rounded-lg px-2.5 py-1 font-medium transition ${
                    currency === cur
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setLocale((prev) => (prev === 'sr' ? 'en' : 'sr'))}
              className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-400" />
              {locale === 'sr' ? 'SR → EN' : 'EN → SR'}
            </button>

            <button
              type="button"
              onClick={() =>
                exportTransactionsToCsv(filteredTransactions, locale, t)
              }
              disabled={filteredTransactions.length === 0}
              title={
                locale === 'sr' ? 'Izvezi u CSV (Excel)' : 'Export CSV (Excel)'
              }
              className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </button>

            <button
              type="button"
              onClick={handleClearAll}
              disabled={transactions.length === 0}
              title={t.actions.clearAll}
              className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.actions.clearAll}</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              title={locale === 'sr' ? 'Odjavi se' : 'Sign out'}
              className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {locale === 'sr' ? 'Odjavi se' : 'Sign out'}
              </span>
            </button>
          </div>
        </header>

        <main className="space-y-6">
          {dbError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-400">
              {dbError}
            </div>
          )}

          {loadingData && transactions.length === 0 && (
            <p className="text-center text-xs text-zinc-500">
              {locale === 'sr'
                ? 'Učitavanje transakcija iz baze...'
                : 'Loading transactions from database...'}
            </p>
          )}

          <SummaryCards
            balance={balance}
            income={income}
            expense={expense}
            savingsRate={savingsRate}
            currency={currency}
            locale={locale}
            t={t}
          />

          <ExpenseChart
            monthlyData={monthlyData}
            categoryData={categoryData}
            currency={currency}
            locale={locale}
            t={t}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <TransactionForm
                defaultCurrency={currency}
                t={t}
                onAdd={handleAdd}
              />
            </div>
            <div className="lg:col-span-2">
              <TransactionList
                transactions={filteredTransactions}
                displayCurrency={currency}
                locale={locale}
                t={t}
                rates={rates}
                onDelete={handleDelete}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
