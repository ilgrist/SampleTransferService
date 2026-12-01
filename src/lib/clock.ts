/**
 * Where the service gets "now" from.
 * Never call `new Date()` in services: take a Clock so tests can fix the time.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};

/** A clock that always returns the given instant. For tests. */
export function fixedClock(iso: string): Clock {
  const instant = new Date(iso);
  return { now: () => new Date(instant) };
}
