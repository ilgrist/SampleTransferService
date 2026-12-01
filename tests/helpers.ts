import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createApp } from "../src/app";
import { createSeedStore, type Store } from "../src/data/store";
import type { Clock } from "../src/lib/clock";

export interface TestServer {
  baseUrl: string;
  store: Store;
  close(): Promise<void>;
}

/** Starts the app on a random port with a fresh seed store. */
export async function startTestServer(options: { clock?: Clock; store?: Store } = {}): Promise<TestServer> {
  const store = options.store ?? createSeedStore();
  const server: Server = createServer(createApp({ store, clock: options.clock }));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    store,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

/** POST /transfers with a JSON body (or a raw string). Returns status and parsed body. */
export async function postTransfer(baseUrl: string, body: unknown): Promise<{ status: number; body: any }> {
  const res = await fetch(`${baseUrl}/transfers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
