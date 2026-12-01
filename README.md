# SampleTransferService

A small transfers API used in the Copilot squad workshop. The squad's mission is ticket [TRX-214](docs/tickets/TRX-214.md): block transfers above the customer's daily limit. On `main` that rule doesn't exist yet.

## Run it

Needs Node 20 or later.

```bash
npm install
npm test          # Vitest
npm run dev       # http://localhost:3000, restarts on change
npm run typecheck
```

## API

| Method | Path | Result |
|---|---|---|
| `GET` | `/health` | `200 { "status": "ok" }` |
| `GET` | `/transfers` | `200 { "transfers": [...] }` |
| `POST` | `/transfers` | `201` with the transfer, or an error |

Request body for `POST /transfers`:

```json
{ "fromAccountId": "ACC-1001-01", "toAccountId": "ACC-2002-01", "amountAgorot": 250000 }
```

All money is in agorot (₪1 = 100), as integers.

Errors look like `{ "error": { "code": "INSUFFICIENT_FUNDS", "message": "..." } }`:

| Status | Code | When |
|---|---|---|
| 400 | `INVALID_JSON` | Body isn't JSON |
| 400 | `VALIDATION_ERROR` | A field is missing or the wrong type |
| 400 | `INVALID_AMOUNT` | Amount isn't a positive integer |
| 400 | `SAME_ACCOUNT` | Source and destination are the same |
| 404 | `ACCOUNT_NOT_FOUND` | Either account doesn't exist |
| 422 | `INSUFFICIENT_FUNDS` | Balance too low |

TRX-214 adds `422 DAILY_LIMIT_EXCEEDED`.

### Try it from PowerShell

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/transfers -ContentType "application/json" `
  -Body '{"fromAccountId":"ACC-1001-01","toAccountId":"ACC-2002-01","amountAgorot":250000}'
```

## Seed data (synthetic)

| Customer | Daily limit | Accounts |
|---|---|---|
| `C-1001` | ₪10,000 (`1_000_000`) | `ACC-1001-01` ₪50,000 · `ACC-1001-02` ₪20,000 |
| `C-2002` | ₪5,000 (`500_000`) | `ACC-2002-01` ₪10,000 |

The seed resets every time the server starts. Balances are well above the daily limit, so the limit, not the balance, is what blocks a large transfer.

## Layout

```
src/
  app.ts                      routes and error responses (node:http, no framework)
  services/transferService.ts business rules
  data/store.ts               in-memory data and seed
  lib/clock.ts                current time (inject a fixed clock in tests)
  errors.ts                   AppError
tests/
  transfers.test.ts           existing API tests
  helpers.ts                  test server and request helpers
  squad-a/  squad-b/          each squad's tests for TRX-214
docs/tickets/TRX-214.md       the ticket
.github/
  copilot-instructions.md     team rules Copilot reads on every request
  prompts/                    reusable prompts, one per role
```

## Copilot prompt files

In VS Code Copilot Chat, type `/` and the prompt's name:

| Prompt | Role |
|---|---|
| `/refine-story` | Analyst: ticket → acceptance criteria and open questions |
| `/test-scenarios` | Tester: criteria → scenario table → Vitest tests |
| `/implement-from-criteria` | Developer: plan first, then implement with tests |
| `/review-change` | Gatekeeper: review the diff against the ticket |

Analysts and testers using Copilot Chat in the browser can copy the text of these files instead.
