'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { z } from 'zod';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from '@/lib/formatters';
import type { TranslationDict } from '@/lib/i18n';
import type {
  CategoryId,
  Currency,
  Transaction,
  TransactionType,
} from '@/lib/types';

interface TransactionFormProps {
  defaultCurrency: Currency;
  t: TranslationDict;
  onAdd: (tx: Transaction) => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function TransactionForm({
  defaultCurrency,
  t,
  onAdd,
}: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [category, setCategory] = useState<CategoryId>('food');
  const [date, setDate] = useState<string>('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDate(getTodayIso());
  }, []);

  const isEnglish = t.form.income === 'Income';
  const titlePlaceholder =
    type === 'income'
      ? isEnglish
        ? 'e.g. Monthly salary'
        : 'npr. Mesečna plata'
      : t.form.titlePlaceholder;
  const notePlaceholder =
    type === 'income'
      ? isEnglish
        ? 'e.g. Bonus, freelance project...'
        : 'npr. Bonus, honorar...'
      : t.form.notePlaceholder;

  const availableCategories =
    type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    setCategory(nextType === 'income' ? 'salary' : 'food');
    setError(null);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const schema = z.object({
      title: z.string().trim().min(2, t.form.errors.titleRequired),
      amount: z.number().finite().positive(t.form.errors.amountPositive),
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, t.form.errors.dateRequired),
    });

    const parsed = schema.safeParse({
      title,
      amount: Number(amount.replace(',', '.')),
      date,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? t.form.errors.titleRequired);
      return;
    }

    const newTransaction: Transaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: parsed.data.title,
      amount: parsed.data.amount,
      currency,
      type,
      category,
      date: parsed.data.date,
      note: note.trim() || undefined,
    };

    onAdd(newTransaction);
    setTitle('');
    setAmount('');
    setNote('');
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-5"
    >
      <h2 className="mb-4 text-sm font-semibold text-zinc-200">
        {t.form.heading}
      </h2>

      {/* Tip transakcije: Prihod / Rashod */}
      <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-zinc-950 p-1">
        <button
          type="button"
          onClick={() => handleTypeChange('expense')}
          className={`rounded-lg py-2 text-xs font-medium transition ${
            type === 'expense'
              ? 'bg-rose-500/20 text-rose-400'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {t.form.expense}
        </button>
        <button
          type="button"
          onClick={() => handleTypeChange('income')}
          className={`rounded-lg py-2 text-xs font-medium transition ${
            type === 'income'
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          {t.form.income}
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs text-zinc-400">
            {t.form.title}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={titlePlaceholder}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-emerald-500"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label className="mb-1 block text-xs text-zinc-400">
              {t.form.amount}
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-emerald-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">
              {t.form.currency}
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100 outline-none transition focus:border-emerald-500"
            >
              <option value="RSD">RSD</option>
              <option value="EUR">EUR</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs text-zinc-400">
              {t.form.category}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100 outline-none transition focus:border-emerald-500"
            >
              {availableCategories.map((catId) => (
                <option key={catId} value={catId}>
                  {t.categories[catId]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">
              {t.form.date}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-2 text-sm text-zinc-100 outline-none transition focus:border-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-zinc-400">
            {t.form.note}
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={notePlaceholder}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-emerald-500"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          {t.actions.save}
        </button>
      </div>
    </form>
  );
}
