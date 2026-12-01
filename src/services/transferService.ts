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

export function createTransferService(store: Store, clock: Clock = systemClock): TransferService {
  let nextId = store.transfers.length + 1;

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

    from.balanceAgorot -= amountAgorot;
    to.balanceAgorot += amountAgorot;

    const transfer: Transfer = {
      id: `T-${String(nextId++).padStart(6, "0")}`,
      fromAccountId,
      toAccountId,
      amountAgorot,
      status: "APPROVED",
      createdAt: clock.now().toISOString(),
    };
    store.transfers.push(transfer);
    return transfer;
  }

  function listTransfers(): Transfer[] {
    return [...store.transfers];
  }

  return { createTransfer, listTransfers };
}
