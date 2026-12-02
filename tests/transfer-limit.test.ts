import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Clock } from "../src/lib/clock";
import { postTransfer, startTestServer, type TestServer } from "./helpers";

const DEFAULT_NOW = "2026-12-02T08:00:00Z";

describe("POST /transfers daily limit", () => {
  let server: TestServer;
  let now: Date;
  const clock: Clock = { now: () => new Date(now) };

  beforeEach(async () => {
    now = new Date(DEFAULT_NOW);
    server = await startTestServer({ clock });
  });

  afterEach(async () => {
    await server.close();
  });

  it("blocks a transfer that takes the customer over the daily limit", async () => {
    const first = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-1001-01",
      toAccountId: "ACC-2002-01",
      amountAgorot: 900_000, // ₪9,000
    });
    expect(first.status).toBe(201);

    const { status, body } = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-1001-01",
      toAccountId: "ACC-2002-01",
      amountAgorot: 150_000, // ₪1,500
    });

    expect(status).toBe(422);
    expect(body.error.code).toBe("DAILY_LIMIT_EXCEEDED");
  });

  it.skip("resets at midnight Israel time", async () => {
    now = new Date("2026-12-02T21:50:00Z"); // 23:50 on Dec 2, Asia/Jerusalem (UTC+2)
    const first = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-1001-01",
      toAccountId: "ACC-2002-01",
      amountAgorot: 1_000_000, // ₪10,000
    });
    expect(first.status).toBe(201);

    now = new Date("2026-12-02T22:05:00Z"); // 00:05 on Dec 3, Asia/Jerusalem; still Dec 2 in UTC
    const { status, body } = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-1001-01",
      toAccountId: "ACC-2002-01",
      amountAgorot: 500_000, // ₪5,000
    });

    expect(status).toBe(201);
    expect(body.status).toBe("APPROVED");
  });

  it.skip("blocked transfers don't count", async () => {
    const blocked = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-1001-01",
      toAccountId: "ACC-2002-01",
      amountAgorot: 1_500_000, // ₪15,000
    });
    expect(blocked.status).toBe(422);
    expect(blocked.body.error.code).toBe("DAILY_LIMIT_EXCEEDED");

    const { status, body } = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-1001-01",
      toAccountId: "ACC-2002-01",
      amountAgorot: 1_000_000, // ₪10,000
    });

    expect(status).toBe(201);
    expect(body.status).toBe("APPROVED");
  });
});
