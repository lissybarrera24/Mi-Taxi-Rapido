export type TransactionIcon = 'walmart' | 'deposit' | 'netflix';

export interface Transaction {
  id: number;
  title: string;
  date: string;
  amount: number;
  icon: TransactionIcon;
}