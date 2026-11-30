const RECENT_SUBMISSIONS = new Map<string, { timestamp: number; result: unknown }>();
const IN_FLIGHT_SUBMISSIONS = new Map<string, Promise<unknown>>();

const DEFAULT_COOLDOWN_MS = 30_000;
const STORAGE_PREFIX = 'prime_housing_sub_idemp:';

function normalizePart(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function buildSubmissionFingerprint(
  namespace: string,
  fields: Record<string, unknown>
): string {
  const orderedKeys = Object.keys(fields).sort();
  const normalized = orderedKeys
    .map((key) => `${key}=${normalizePart(fields[key])}`)
    .join('|');
  return `${namespace}:${normalized}`;
}

function readSessionEntry(fingerprint: string, cooldownMs: number): unknown | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${fingerprint}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { timestamp?: number; result?: unknown };
    if (
      typeof parsed?.timestamp === 'number' &&
      Date.now() - parsed.timestamp <= cooldownMs &&
      parsed.result
    ) {
      return parsed.result;
    }
    window.sessionStorage.removeItem(`${STORAGE_PREFIX}${fingerprint}`);
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
  return null;
}

function writeSessionEntry(fingerprint: string, result: unknown): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(
      `${STORAGE_PREFIX}${fingerprint}`,
      JSON.stringify({ timestamp: Date.now(), result })
    );
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

/**
 * Ensures accidental double-clicks, concurrent calls, or rapid identical retries
 * within `cooldownMs` do not write duplicate records to Firestore.
 * Failed submissions clear the lock immediately so legitimate retries succeed.
 */
export async function runWithSubmissionIdempotency<T>(
  fingerprint: string,
  operation: () => Promise<T>,
  cooldownMs: number = DEFAULT_COOLDOWN_MS
): Promise<T> {
  const now = Date.now();
  const recent = RECENT_SUBMISSIONS.get(fingerprint);
  if (recent && now - recent.timestamp <= cooldownMs) {
    return recent.result as T;
  }

  const sessionCached = readSessionEntry(fingerprint, cooldownMs);
  if (sessionCached) {
    RECENT_SUBMISSIONS.set(fingerprint, { timestamp: now, result: sessionCached });
    return sessionCached as T;
  }

  const existingPromise = IN_FLIGHT_SUBMISSIONS.get(fingerprint);
  if (existingPromise) {
    return existingPromise as Promise<T>;
  }

  const pending = (async () => {
    try {
      const result = await operation();
      RECENT_SUBMISSIONS.set(fingerprint, { timestamp: Date.now(), result });
      writeSessionEntry(fingerprint, result);
      return result;
    } finally {
      IN_FLIGHT_SUBMISSIONS.delete(fingerprint);
    }
  })();

  IN_FLIGHT_SUBMISSIONS.set(fingerprint, pending);
  return pending;
}

export function clearSubmissionIdempotencyCache(): void {
  RECENT_SUBMISSIONS.clear();
  IN_FLIGHT_SUBMISSIONS.clear();
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const toRemove: string[] = [];
      for (let i = 0; i < window.sessionStorage.length; i += 1) {
        const key = window.sessionStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          toRemove.push(key);
        }
      }
      toRemove.forEach((k) => window.sessionStorage.removeItem(k));
    }
  } catch {
    // Ignore
  }
}
