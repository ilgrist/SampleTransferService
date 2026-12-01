/**
 * In-memory data store. All money is in agorot (integers): ₪1 = 100.
 * Seed data is synthetic. Never put real customer data here.
 */

export interface Customer {
  id: string;
  name: string;
  /** Maximum total of outgoing transfers per day, in agorot. */
  dailyLimitAgorot: number;
}

export interface Account {
  id: string;
  customerId: string;
  balanceAgorot: number;
}

export type TransferStatus = "APPROVED";

export interface Transfer {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amountAgorot: number;
  status: TransferStatus;
  /** ISO 8601 timestamp, UTC. */
  createdAt: string;
}

export interface Store {
  customers: Map<string, Customer>;
  accounts: Map<string, Account>;
  transfers: Transfer[];
}

export function createSeedStore(): Store {
  const customers: Customer[] = [
    { id: "C-1001", name: "Test Customer 1001", dailyLimitAgorot: 1_000_000 }, // ₪10,000
    { id: "C-2002", name: "Test Customer 2002", dailyLimitAgorot: 500_000 }, // ₪5,000
  ];

  const accounts: Account[] = [
    { id: "ACC-1001-01", customerId: "C-1001", balanceAgorot: 5_000_000 }, // ₪50,000 current
    { id: "ACC-1001-02", customerId: "C-1001", balanceAgorot: 2_000_000 }, // ₪20,000 savings
    { id: "ACC-2002-01", customerId: "C-2002", balanceAgorot: 1_000_000 }, // ₪10,000 current
  ];

  return {
    customers: new Map(customers.map((c) => [c.id, c])),
    accounts: new Map(accounts.map((a) => [a.id, a])),
    transfers: [],
  };
}
