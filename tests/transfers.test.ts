import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fixedClock } from "../src/lib/clock";
import { postTransfer, startTestServer, type TestServer } from "./helpers";

describe("POST /transfers", () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startTestServer({ clock: fixedClock("2026-12-02T08:00:00Z") });
  });

  afterEach(async () => {
    await server.close();
  });

  it("approves a valid transfer and moves the money", async () => {
    const { status, body } = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-1001-01",
      toAccountId: "ACC-2002-01",
      amountAgorot: 250_000, // ₪2,500
    });

    expect(status).toBe(201);
    expect(body).toMatchObject({
      id: "T-000001",
      fromAccountId: "ACC-1001-01",
      toAccountId: "ACC-2002-01",
      amountAgorot: 250_000,
      status: "APPROVED",
      createdAt: "2026-12-02T08:00:00.000Z",
    });
    expect(server.store.accounts.get("ACC-1001-01")?.balanceAgorot).toBe(4_750_000);
    expect(server.store.accounts.get("ACC-2002-01")?.balanceAgorot).toBe(1_250_000);
  });

  it("rejects an amount that is not a whole number of agorot", async () => {
    const { status, body } = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-1001-01",
      toAccountId: "ACC-2002-01",
      amountAgorot: 10.5,
    });

    expect(status).toBe(400);
    expect(body.error.code).toBe("INVALID_AMOUNT");
  });

  it("rejects a zero amount", async () => {
    const { status, body } = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-1001-01",
      toAccountId: "ACC-2002-01",
      amountAgorot: 0,
    });

    expect(status).toBe(400);
    expect(body.error.code).toBe("INVALID_AMOUNT");
  });

  it("rejects a transfer to the same account", async () => {
    const { status, body } = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-1001-01",
      toAccountId: "ACC-1001-01",
      amountAgorot: 1_000,
    });

    expect(status).toBe(400);
    expect(body.error.code).toBe("SAME_ACCOUNT");
  });

  it("returns 404 for an unknown account", async () => {
    const { status, body } = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-9999-01",
      toAccountId: "ACC-2002-01",
      amountAgorot: 1_000,
    });

    expect(status).toBe(404);
    expect(body.error).toMatchObject({ code: "ACCOUNT_NOT_FOUND", accountId: "ACC-9999-01" });
  });

  it("returns 422 when the balance is too low, and moves nothing", async () => {
    const { status, body } = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-2002-01",
      toAccountId: "ACC-1001-01",
      amountAgorot: 1_000_001,
    });

    expect(status).toBe(422);
    expect(body.error.code).toBe("INSUFFICIENT_FUNDS");
    expect(server.store.accounts.get("ACC-2002-01")?.balanceAgorot).toBe(1_000_000);
    expect(server.store.transfers).toHaveLength(0);
  });

  it("returns 400 for a missing field", async () => {
    const { status, body } = await postTransfer(server.baseUrl, {
      fromAccountId: "ACC-1001-01",
      amountAgorot: 1_000,
    });

    expect(status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 400 for a body that is not JSON", async () => {
    const { status, body } = await postTransfer(server.baseUrl, "not json");

    expect(status).toBe(400);
    expect(body.error.code).toBe("INVALID_JSON");
  });
});
