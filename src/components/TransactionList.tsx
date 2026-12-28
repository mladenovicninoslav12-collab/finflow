'use client';

import { useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import {
  CATEGORY_META,
  convertCurrency,
  DEFAULT_RATES_PER_EUR,
  formatCurrency,
  formatDate,
} from '@/lib/formatters';
import type { TranslationDict } from '@/lib/i18n';
import type { Currency, Locale, Transaction, TransactionType } from '@/lib/types';

interface TransactionListProps {
  transactions: Transaction[];
  displayCurrency: Currency;
  locale: Locale;
  t: TranslationDict;
  rates?: Record<Currency, number>;
  onDelete: (id: string) => void;
}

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

function formatTxDate(dateIso: string, locale: Locale): string {
  if (locale === 'sr') {
    const parts = dateIso.split('-').map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      const [y, m, d] = parts;
      return `${d}. ${SR_MONTHS_SHORT[m - 1] ?? m} ${y}.`;
    }
  }
  return formatDate(dateIso, locale);
}

export function TransactionList({
  transactions,
  displayCurrency,
  locale,
  t,
  rates = DEFAULT_RATES_PER_EUR,
  onDelete,
}: TransactionListProps) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | TransactionType>('all');

  const query = search.trim().toLowerCase();
  const filtered = transactions
    .filter((tx) => (filterType === 'all' ? true : tx.type === filterType))
    .filter((tx) => {
      if (!query) return true;
      return (
        tx.title.toLowerCase().includes(query) ||
        (tx.note?.toLowerCase().includes(query) ?? false) ||
        t.categories[tx.category].toLowerCase().includes(query)
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-sm font-semibold text-zinc-200">
          {t.list.heading}{' '}
          <span className="ml-1 text-xs font-normal text-zinc-500">
            ({filtered.length})
          </span>
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-zinc-950 p-1 text-xs">
            {(['all', 'income', 'expense'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFilterType(option)}
                className={`rounded-lg px-3 py-1 font-medium transition ${
                  filterType === option
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {option === 'all'
                  ? t.list.filterAll
                  : option === 'income'
                    ? t.list.filterIncome
                    : t.list.filterExpense}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:w-56 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.list.searchPlaceholder}
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder-zinc-600 outline-none transition focus:border-emerald-500"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-zinc-500">{t.list.empty}</p>
      ) : (
        <>
          {/* Mobilni prikaz: čiste kartice bez horizontalnog skrolovanja */}
          <div className="space-y-2.5 sm:hidden">
            {filtered.map((tx) => {
              const meta = CATEGORY_META[tx.category];
              const converted = convertCurrency(
                tx.amount,
                tx.currency,
                displayCurrency,
                rates
              );
              const isIncome = tx.type === 'income';
              return (
                <div
                  key={tx.id}
                  className="rounded-xl border border-zinc-800/70 bg-zinc-950/60 p-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-100">
                        {tx.title}
                      </p>
                      {tx.note && (
                        <p className="mt-0.5 truncate text-xs text-zinc-500">
                          {tx.note}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={`text-sm font-semibold ${
                          isIncome ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(converted, displayCurrency, locale)}
                      </p>
                      {tx.currency !== displayCurrency && (
                        <p className="text-[11px] text-zinc-500">
                          ({formatCurrency(tx.amount, tx.currency, locale)})
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-800/80 px-2.5 py-0.5 text-[11px] text-zinc-300">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: meta.color }}
                        />
                        {t.categories[tx.category]}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        {formatTxDate(tx.date, locale)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDelete(tx.id)}
                      title={t.actions.delete}
                      className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop prikaz: pregledna tabela */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-800/80 text-xs text-zinc-500">
                  <th className="pb-2.5 pr-4 font-medium">{t.list.colDate}</th>
                  <th className="pb-2.5 pr-4 font-medium">
                    {t.list.colDescription}
                  </th>
                  <th className="pb-2.5 pr-4 font-medium">
                    {t.list.colCategory}
                  </th>
                  <th className="pb-2.5 pr-4 text-right font-medium">
                    {t.list.colAmount}
                  </th>
                  <th className="pb-2.5 text-right font-medium">
                    {t.list.colAction}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {filtered.map((tx) => {
                  const meta = CATEGORY_META[tx.category];
                  const converted = convertCurrency(
                    tx.amount,
                    tx.currency,
                    displayCurrency,
                    rates
                  );
                  const isIncome = tx.type === 'income';
                  return (
                    <tr
                      key={tx.id}
                      className="group transition hover:bg-zinc-800/30"
                    >
                      <td className="whitespace-nowrap py-3 pr-4 text-xs text-zinc-400">
                        {formatTxDate(tx.date, locale)}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-zinc-100">{tx.title}</p>
                        {tx.note && (
                          <p className="text-xs text-zinc-500">{tx.note}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-800/80 px-2.5 py-1 text-xs text-zinc-300">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: meta.color }}
                          />
                          {t.categories[tx.category]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4 text-right">
                        <p
                          className={`font-semibold ${
                            isIncome ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatCurrency(converted, displayCurrency, locale)}
                        </p>
                        {tx.currency !== displayCurrency && (
                          <p className="text-[11px] text-zinc-500">
                            ({formatCurrency(tx.amount, tx.currency, locale)})
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDelete(tx.id)}
                          title={t.actions.delete}
                          className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
