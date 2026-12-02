# SampleTransferService: team rules for Claude

## Domain
- Money is always an integer in agorot. Never use floating point for amounts.
- Daily limits reset at midnight Israel time (Asia/Jerusalem), not UTC.

## Code
- Errors go through AppError, with a stable error code such as DAILY_LIMIT_EXCEEDED.
- Get the time from the injected clock, never from Date.now() directly.
- Tests use Vitest. Follow the style of tests/transfers.test.ts.

## How we work
- Plan before changing code: list the files you'll change and why.
- Never modify or delete a test to make it pass. If a test looks wrong, stop and say so.
- Run npm test after every change and report the result.
- No customer data in prompts, code or logs. Use seed data only.
