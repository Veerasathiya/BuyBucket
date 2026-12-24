import { useSyncExternalStore } from 'react';

/**
 * Shared clocks: every component that needs the current time subscribes to one interval
 * instead of creating its own (and render stays pure: no `Date.now()` during render).
 */
function createClock(intervalMs: number) {
  const listeners = new Set<() => void>();
  let now = Date.now();
  let timer: ReturnType<typeof setInterval> | null = null;

  const tick = () => {
    now = Date.now();
    listeners.forEach((listener) => listener());
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (!timer) {
        now = Date.now();
        timer = setInterval(tick, intervalMs);
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && timer) {
          clearInterval(timer);
          timer = null;
        }
      };
    },
    getSnapshot: () => now,
  };
}

const secondClock = createClock(1000);
const minuteClock = createClock(30_000);

/** Current time, updated every second. */
export function useNow(): number {
  return useSyncExternalStore(secondClock.subscribe, secondClock.getSnapshot, secondClock.getSnapshot);
}

/** Current time, updated every 30 seconds (relative timestamps such as "5m ago"). */
export function useCoarseNow(): number {
  return useSyncExternalStore(minuteClock.subscribe, minuteClock.getSnapshot, minuteClock.getSnapshot);
}

/** Milliseconds left until `target` (0 when it has passed). */
export function useCountdown(target: string | number | undefined): number {
  const now = useNow();
  if (target === undefined) return 0;
  const end = typeof target === 'number' ? target : Date.parse(target);
  return Math.max(0, end - now);
}
