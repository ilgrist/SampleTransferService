/**
 * An error the API returns to the caller on purpose.
 * Throw it from services; the HTTP layer turns it into
 * `{ "error": { "code", "message", ...details } }` with `status`.
 */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "AppError";
  }
}
