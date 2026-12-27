import type { TranslationDict } from './i18n';
import type { Locale, Transaction } from './types';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  locale: Locale,
  t: TranslationDict
): void {
  if (transactions.length === 0) return;

  const headers =
    locale === 'sr'
      ? ['Datum', 'Tip', 'Opis', 'Kategorija', 'Iznos', 'Valuta', 'Napomena']
      : ['Date', 'Type', 'Description', 'Category', 'Amount', 'Currency', 'Note'];

  const rows = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) => [
      tx.date,
      tx.type === 'income' ? t.form.income : t.form.expense,
      tx.title,
      t.categories[tx.category],
      tx.type === 'income' ? tx.amount : -tx.amount,
      tx.currency,
      tx.note ?? '',
    ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  // \uFEFF (UTF-8 BOM) omogućava da Excel ispravno prikaže č, ć, đ, š, ž
  const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `finflow-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
