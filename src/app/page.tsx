'use client';

import { useEffect, useMemo, useState } from 'react';
import { Globe, Trash2, TrendingUp } from 'lucide-react';
import {
  ExpenseChart,
  type CategorySlice,
  type MonthlyPoint,
} from '@/components/ExpenseChart';
import { SummaryCards } from '@/components/SummaryCards';
import { TransactionForm } from '@/components/TransactionForm';
import { TransactionList } from '@/components/TransactionList';
import { CATEGORY_META, convertCurrency } from '@/lib/formatters';
import { getDictionary } from '@/lib/i18n';
import type { Currency, Locale, Transaction } from '@/lib/types';

const STORAGE_KEY = 'finflow_transactions_v2';
const LOCALE_KEY = 'finflow_locale_v1';
const CURRENCY_KEY = 'finflow_currency_v1';

export default function HomePage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [locale, setLocale] = useState<Locale>('sr');
  const [currency, setCurrency] = useState<Currency>('RSD');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedTx = localStorage.getItem(STORAGE_KEY);
      if (savedTx) {
        const parsed = JSON.parse(savedTx) as Transaction[];
        if (Array.isArray(parsed)) setTransactions(parsed);
      }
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
      // Ako je localStorage oštećen, nastavljamo sa praznim stanjem
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }, [transactions, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem(LOCALE_KEY, locale);
  }, [locale, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem(CURRENCY_KEY, currency);
  }, [currency, isLoaded]);

  const t = getDictionary(locale);

  const { balance, income, expense, savingsRate, monthlyData, categoryData } =
    useMemo(() => {
      let totalIncome = 0;
      let totalExpense = 0;
      const monthlyMap = new Map<string, { income: number; expense: number }>();
      const categoryMap = new Map<string, number>();

      for (const tx of transactions) {
        const converted = convertCurrency(tx.amount, tx.currency, currency);
        const monthKey = tx.date.slice(0, 7);
        const monthEntry = monthlyMap.get(monthKey) ?? {
          income: 0,
          expense: 0,
        };

        if (tx.type === 'income') {
          totalIncome += converted;
          monthEntry.income += converted;
        } else {
          totalExpense += converted;
          monthEntry.expense += converted;
          categoryMap.set(
            tx.category,
            (categoryMap.get(tx.category) ?? 0) + converted
          );
        }
        monthlyMap.set(monthKey, monthEntry);
      }

      const netBalance = totalIncome - totalExpense;
      const rate = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0;

      const intlLocale = locale === 'sr' ? 'sr-RS' : 'en-US';
      const sortedMonths: MonthlyPoint[] = Array.from(monthlyMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, values]) => {
          const [y, m] = key.split('-').map(Number);
          const label = new Intl.DateTimeFormat(intlLocale, {
            month: 'short',
            year: '2-digit',
          }).format(new Date(y, m - 1, 1));
          return {
            month: label,
            income: Math.round(values.income),
            expense: Math.round(values.expense),
          };
        });

      const sortedCategories: CategorySlice[] = Array.from(
        categoryMap.entries()
      )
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
        monthlyData: sortedMonths,
        categoryData: sortedCategories,
      };
    }, [transactions, currency, locale, t]);

  function handleAdd(tx: Transaction) {
    setTransactions((prev) => [tx, ...prev]);
  }

  function handleDelete(id: string) {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
  }

  function handleClearAll() {
    if (transactions.length === 0) return;
    if (window.confirm(t.actions.confirmClear)) {
      setTransactions([]);
    }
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
              <p className="text-xs text-zinc-400">{t.tagline}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              onClick={handleClearAll}
              disabled={transactions.length === 0}
              title={t.actions.clearAll}
              className="flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.actions.clearAll}</span>
            </button>
          </div>
        </header>

        <main className="space-y-6">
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
                transactions={transactions}
                displayCurrency={currency}
                locale={locale}
                t={t}
                onDelete={handleDelete}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
