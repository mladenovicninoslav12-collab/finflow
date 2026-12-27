import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { CategoryId, CategoryMeta, Currency, Locale } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const DEFAULT_RATES_PER_EUR: Record<Currency, number> = {
  EUR: 1,
  RSD: 117.2,
  USD: 1.09,
};

export function convertCurrency(
  amount: number,
  from: Currency,
  to: Currency,
  rates: Record<Currency, number> = DEFAULT_RATES_PER_EUR
): number {
  if (from === to) return amount;
  const amountInEur = amount / rates[from];
  return amountInEur * rates[to];
}

export function formatCurrency(
  amount: number,
  currency: Currency,
  locale: Locale
): string {
  const intlLocale = locale === 'sr' ? 'sr-RS' : 'en-US';
  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'RSD' ? 0 : 2,
  }).format(amount);
}

export function formatDate(isoDate: string, locale: Locale): string {
  const intlLocale = locale === 'sr' ? 'sr-RS' : 'en-US';
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat(intlLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export const CATEGORY_META: Record<CategoryId, CategoryMeta> = {
  salary: { id: 'salary', type: 'income', color: '#10b981' },
  freelance: { id: 'freelance', type: 'income', color: '#14b8a6' },
  investment: { id: 'investment', type: 'income', color: '#0ea5e9' },
  other_income: { id: 'other_income', type: 'income', color: '#6366f1' },
  housing: { id: 'housing', type: 'expense', color: '#f97316' },
  food: { id: 'food', type: 'expense', color: '#ef4444' },
  transport: { id: 'transport', type: 'expense', color: '#eab308' },
  subscriptions: { id: 'subscriptions', type: 'expense', color: '#8b5cf6' },
  utilities: { id: 'utilities', type: 'expense', color: '#ec4899' },
  entertainment: { id: 'entertainment', type: 'expense', color: '#06b6d4' },
  health: { id: 'health', type: 'expense', color: '#22c55e' },
  shopping: { id: 'shopping', type: 'expense', color: '#f43f5e' },
  other_expense: { id: 'other_expense', type: 'expense', color: '#64748b' },
};

export const INCOME_CATEGORIES: CategoryId[] = Object.values(CATEGORY_META)
  .filter((c) => c.type === 'income')
  .map((c) => c.id);

export const EXPENSE_CATEGORIES: CategoryId[] = Object.values(CATEGORY_META)
  .filter((c) => c.type === 'expense')
  .map((c) => c.id);
