'use client';

import { ArrowDownRight, ArrowUpRight, PiggyBank, Wallet } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import type { TranslationDict } from '@/lib/i18n';
import type { Currency, Locale } from '@/lib/types';

interface SummaryCardsProps {
  balance: number;
  income: number;
  expense: number;
  savingsRate: number;
  currency: Currency;
  locale: Locale;
  t: TranslationDict;
}

export function SummaryCards({
  balance,
  income,
  expense,
  savingsRate,
  currency,
  locale,
  t,
}: SummaryCardsProps) {
  const cards = [
    {
      label: t.summary.balance,
      value: formatCurrency(balance, currency, locale),
      icon: Wallet,
      accent: balance >= 0 ? 'text-emerald-400' : 'text-rose-400',
      badgeBg: 'bg-emerald-500/10 text-emerald-400',
    },
    {
      label: t.summary.income,
      value: formatCurrency(income, currency, locale),
      icon: ArrowUpRight,
      accent: 'text-emerald-400',
      badgeBg: 'bg-emerald-500/10 text-emerald-400',
    },
    {
      label: t.summary.expense,
      value: formatCurrency(expense, currency, locale),
      icon: ArrowDownRight,
      accent: 'text-rose-400',
      badgeBg: 'bg-rose-500/10 text-rose-400',
    },
    {
      label: t.summary.savingsRate,
      value: `${savingsRate.toFixed(1)}%`,
      icon: PiggyBank,
      accent: savingsRate >= 20 ? 'text-sky-400' : 'text-amber-400',
      badgeBg: 'bg-sky-500/10 text-sky-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-5 backdrop-blur transition hover:border-zinc-700"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-400">
                {card.label}
              </span>
              <div className={`rounded-xl p-2 ${card.badgeBg}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className={`mt-3 text-2xl font-semibold tracking-tight ${card.accent}`}>
              {card.value}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {t.summary.allInCurrency} {currency}
            </p>
          </div>
        );
      })}
    </div>
  );
}
