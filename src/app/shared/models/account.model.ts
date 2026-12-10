export interface Movement {
  id: string;
  type: string;
  category: string;
  amount: number;
  balanceAfter: number;
  currency: string;
  description: string;
  createdAtUtc: string;
}

export interface Account {
  accountId: string;
  accountNumber: string;
  currency: string;
  balance: number;
  status: string;
  movements: Movement[];
}
