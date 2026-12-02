import { AppError } from "../errors";
import type { Store, Transfer } from "../data/store";
import { systemClock, type Clock } from "../lib/clock";

export interface CreateTransferInput {
  fromAccountId: string;
  toAccountId: string;
  amountAgorot: number;
}

export interface TransferService {
  createTransfer(input: CreateTransferInput): Transfer;
  listTransfers(): Transfer[];
}

const AGOROT_PER_SHEKEL = 100;
const LIMIT_TIME_ZONE = "Asia/Jerusalem";

// en-CA formats dates as YYYY-MM-DD.
const limitDayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: LIMIT_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function dayKey(date: Date): string {
  return limitDayFormat.format(date);
}

function formatShekels(agorot: number): string {
  const shekels = Math.trunc(agorot / AGOROT_PER_SHEKEL).toLocaleString("en-US");
  const rest = String(agorot % AGOROT_PER_SHEKEL).padStart(2, "0");
  return `₪${shekels}.${rest}`;
}

export function createTransferService(store: Store, clock: Clock = systemClock): TransferService {
  let nextId = store.transfers.length + 1;

  function approvedTodayAgorot(customerId: string, now: Date): number {
    const today = dayKey(now);
    return store.transfers
      .filter((t) => t.status === "APPROVED")
      .filter((t) => store.accounts.get(t.fromAccountId)?.customerId === customerId)
      .filter((t) => dayKey(new Date(t.createdAt)) === today)
      .reduce((sum, t) => sum + t.amountAgorot, 0);
  }

  function createTransfer(input: CreateTransferInput): Transfer {
    const { fromAccountId, toAccountId, amountAgorot } = input;

    if (!Number.isInteger(amountAgorot) || amountAgorot <= 0) {
      throw new AppError(400, "INVALID_AMOUNT", "amountAgorot must be a positive integer.");
    }

    if (fromAccountId === toAccountId) {
      throw new AppError(400, "SAME_ACCOUNT", "Source and destination accounts must differ.");
    }

    const from = store.accounts.get(fromAccountId);
    if (!from) {
      throw new AppError(404, "ACCOUNT_NOT_FOUND", `Account ${fromAccountId} not found.`, {
        accountId: fromAccountId,
      });
    }

    const to = store.accounts.get(toAccountId);
    if (!to) {
      throw new AppError(404, "ACCOUNT_NOT_FOUND", `Account ${toAccountId} not found.`, {
        accountId: toAccountId,
      });
    }

    if (from.balanceAgorot < amountAgorot) {
      throw new AppError(422, "INSUFFICIENT_FUNDS", "The source account balance is too low.", {
        balanceAgorot: from.balanceAgorot,
      });
    }

    const customer = store.customers.get(from.customerId);
    if (!customer) {
      throw new AppError(404, "CUSTOMER_NOT_FOUND", `Customer ${from.customerId} not found.`, {
        customerId: from.customerId,
      });
    }

    const now = clock.now();
    const remainingAgorot = Math.max(0, customer.dailyLimitAgorot - approvedTodayAgorot(customer.id, now));
    if (amountAgorot > remainingAgorot) {
      throw new AppError(
        422,
        "DAILY_LIMIT_EXCEEDED",
        `This transfer exceeds your daily limit. You have ${formatShekels(remainingAgorot)} left today.`,
        { remainingAgorot },
      );
    }

    from.balanceAgorot -= amountAgorot;
    to.balanceAgorot += amountAgorot;

    const transfer: Transfer = {
      id: `T-${String(nextId++).padStart(6, "0")}`,
      fromAccountId,
      toAccountId,
      amountAgorot,
      status: "APPROVED",
      createdAt: now.toISOString(),
    };
    store.transfers.push(transfer);
    return transfer;
  }

  function listTransfers(): Transfer[] {
    return [...store.transfers];
  }

  return { createTransfer, listTransfers };
}
