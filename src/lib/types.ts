export type TransactionType = 'income' | 'expense';

export type Currency = 'RSD' | 'EUR' | 'USD';

export type Locale = 'sr' | 'en';

export type CategoryId =
  | 'salary'
  | 'freelance'
  | 'investment'
  | 'other_income'
  | 'housing'
  | 'food'
  | 'transport'
  | 'subscriptions'
  | 'utilities'
  | 'entertainment'
  | 'health'
  | 'shopping'
  | 'other_expense';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  currency: Currency;
  type: TransactionType;
  category: CategoryId;
  date: string;
  note?: string;
}

export interface CategoryMeta {
  id: CategoryId;
  type: TransactionType;
  color: string;
}
