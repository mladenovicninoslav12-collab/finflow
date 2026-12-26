'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency } from '@/lib/formatters';
import type { TranslationDict } from '@/lib/i18n';
import type { Currency, Locale } from '@/lib/types';

export interface MonthlyPoint {
  month: string;
  income: number;
  expense: number;
}

export interface CategorySlice {
  name: string;
  value: number;
  color: string;
}

interface ExpenseChartProps {
  monthlyData: MonthlyPoint[];
  categoryData: CategorySlice[];
  currency: Currency;
  locale: Locale;
  t: TranslationDict;
}

export function ExpenseChart({
  monthlyData,
  categoryData,
  currency,
  locale,
  t,
}: ExpenseChartProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Mesečni trend: prihodi vs rashodi */}
      <div className="min-w-0 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-5 lg:col-span-2">
        <h2 className="mb-4 text-sm font-semibold text-zinc-200">
          {t.charts.monthlyTrend}
        </h2>
        {monthlyData.length === 0 ? (
          <p className="py-20 text-center text-sm text-zinc-500">
            {t.charts.noData}
          </p>
        ) : (
          <div className="h-72 w-full min-w-0">

            <ResponsiveContainer width="100%" height={288} minWidth={0}>
              <BarChart data={monthlyData} barGap={6}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#27272a"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  stroke="#71717a"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#71717a"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val: number) =>
                    val >= 1000 ? `${Math.round(val / 1000)}k` : `${val}`
                  }
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  contentStyle={{
                    backgroundColor: '#18181b',
                    borderColor: '#3f3f46',
                    borderRadius: '12px',
                    color: '#f4f4f5',
                  }}
                  formatter={(value) =>
                    formatCurrency(Number(value ?? 0), currency, locale)
                  }
                />
                <Bar
                  dataKey="income"
                  name={t.charts.incomeLabel}
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="expense"
                  name={t.charts.expenseLabel}
                  fill="#f43f5e"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Rashodi po kategorijama */}
      <div className="min-w-0 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-5">
        <h2 className="mb-4 text-sm font-semibold text-zinc-200">
          {t.charts.byCategory}
        </h2>
        {categoryData.length === 0 ? (
          <p className="py-20 text-center text-sm text-zinc-500">
            {t.charts.noData}
          </p>
        ) : (
          <div className="flex flex-col items-center">
            <div className="h-52.5 w-full min-w-0">

              <ResponsiveContainer width="100%" height={210} minWidth={0}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      borderColor: '#3f3f46',
                      borderRadius: '12px',
                      color: '#f4f4f5',
                    }}
                    formatter={(value) =>
                      formatCurrency(Number(value ?? 0), currency, locale)
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 w-full space-y-2">
              {categoryData.slice(0, 5).map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="flex items-center gap-2 text-zinc-300">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>
                  <span className="font-medium text-zinc-400">
                    {formatCurrency(item.value, currency, locale)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
