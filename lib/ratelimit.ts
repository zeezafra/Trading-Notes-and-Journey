// Best-effort brute-force protection for the login form.
// Limit: on a serverless host each running copy of the site keeps its own counter, and counters reset
// when a copy restarts. This slows guessing down; it does not stop a determined attacker.
// The real protection is a long passphrase. A Vercel Firewall rate-limit rule on /login adds more (see README).

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;

const failures = new Map<string, { count: number; first: number }>();

function prune(now: number) {
  if (failures.size < 500) return;
  for (const [key, v] of failures) if (now - v.first > WINDOW_MS) failures.delete(key);
}

/** Minutes left on a lockout, or 0 if this key may try. */
export function lockedMinutes(key: string, now = Date.now()): number {
  const v = failures.get(key);
  if (!v) return 0;
  if (now - v.first > WINDOW_MS) {
    failures.delete(key);
    return 0;
  }
  return v.count >= MAX_FAILURES ? Math.ceil((WINDOW_MS - (now - v.first)) / 60000) : 0;
}

export function recordFailure(key: string, now = Date.now()) {
  prune(now);
  const v = failures.get(key);
  if (!v || now - v.first > WINDOW_MS) failures.set(key, { count: 1, first: now });
  else v.count += 1;
}

export function clearFailures(key: string) {
  failures.delete(key);
}
