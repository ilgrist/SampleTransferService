import type { IncomingMessage, RequestListener, ServerResponse } from "node:http";
import { AppError } from "./errors";
import { createSeedStore, type Store } from "./data/store";
import { systemClock, type Clock } from "./lib/clock";
import { createTransferService, type CreateTransferInput } from "./services/transferService";

export interface AppOptions {
  store?: Store;
  clock?: Clock;
}

/** Builds the HTTP handler. Routes: GET /health, GET /transfers, POST /transfers. */
export function createApp(options: AppOptions = {}): RequestListener {
  const store = options.store ?? createSeedStore();
  const clock = options.clock ?? systemClock;
  const transfers = createTransferService(store, clock);

  return async (req, res) => {
    try {
      const path = new URL(req.url ?? "/", "http://localhost").pathname;

      if (req.method === "GET" && path === "/health") {
        return sendJson(res, 200, { status: "ok" });
      }

      if (req.method === "GET" && path === "/transfers") {
        return sendJson(res, 200, { transfers: transfers.listTransfers() });
      }

      if (req.method === "POST" && path === "/transfers") {
        const body = await readJson(req);
        const transfer = transfers.createTransfer(parseCreateTransfer(body));
        return sendJson(res, 201, transfer);
      }

      throw new AppError(404, "NOT_FOUND", `No route for ${req.method} ${path}.`);
    } catch (err) {
      if (err instanceof AppError) {
        return sendJson(res, err.status, {
          error: { code: err.code, message: err.message, ...err.details },
        });
      }
      console.error(err);
      return sendJson(res, 500, { error: { code: "INTERNAL_ERROR", message: "Unexpected error." } });
    }
  };
}

function parseCreateTransfer(body: unknown): CreateTransferInput {
  if (typeof body !== "object" || body === null) {
    throw new AppError(400, "VALIDATION_ERROR", "Body must be a JSON object.");
  }
  const { fromAccountId, toAccountId, amountAgorot } = body as Record<string, unknown>;
  if (typeof fromAccountId !== "string" || typeof toAccountId !== "string") {
    throw new AppError(400, "VALIDATION_ERROR", "fromAccountId and toAccountId must be strings.");
  }
  if (typeof amountAgorot !== "number") {
    throw new AppError(400, "VALIDATION_ERROR", "amountAgorot must be a number.");
  }
  return { fromAccountId, toAccountId, amountAgorot };
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const text = Buffer.concat(chunks).toString("utf8");
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError(400, "INVALID_JSON", "Request body is not valid JSON.");
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}
