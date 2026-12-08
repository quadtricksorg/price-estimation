/**
 * Versioned, validated localStorage helpers.
 *
 * Every key stores an envelope:
 *   { "version": 1, "updatedAt": "2026-12-07T10:00:00.000Z", "data": { ... } }
 *
 * • Reads validate data and fall back to defaults if it is missing or corrupt.
 * • Writes skip when nothing changed and report quota / availability errors.
 * • Migrations run when an older `version` is found.
 */

export const STORAGE_VERSION = 1;

export const STORAGE_KEYS = {
  calculator: 'quadtricks_calculator_state',
  customer: 'quadtricks_customer_details',
  savedEstimates: 'quadtricks_saved_estimates',
  preferences: 'quadtricks_preferences',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export interface StorageEnvelope<T> {
  version: number;
  updatedAt: string;
  data: T;
}

export type WriteResult = { ok: true; skipped?: boolean } | { ok: false; error: 'quota' | 'unavailable' | 'unknown'; message: string };

/** Validator: returns a clean value or null if the input is unusable. */
export type Validator<T> = (raw: unknown) => T | null;
/** Migrates data saved by an older app version to the current shape. */
export type Migration = (data: unknown, fromVersion: number) => unknown;

const lastWritten = new Map<string, string>();

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const probe = '__qt_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

export function isStorageAvailable(): boolean {
  return getStorage() !== null;
}

/** Parse JSON without throwing. */
export function safeJsonParse(text: string | null): unknown {
  if (text == null) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isEnvelope(value: unknown): value is StorageEnvelope<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as StorageEnvelope<unknown>).version === 'number' &&
    'data' in (value as object)
  );
}

export interface ReadResult<T> {
  value: T;
  status: 'restored' | 'empty' | 'corrupt' | 'unavailable';
  updatedAt?: string;
}

/** Read a key, validate it and fall back to `fallback`. Never throws. */
export function readStorage<T>(key: string, validate: Validator<T>, fallback: T, migrate?: Migration): ReadResult<T> {
  const storage = getStorage();
  if (!storage) return { value: fallback, status: 'unavailable' };
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return { value: fallback, status: 'unavailable' };
  }
  if (raw == null) return { value: fallback, status: 'empty' };

  const parsed = safeJsonParse(raw);
  if (!isEnvelope(parsed)) {
    console.warn(`[storage] "${key}" was unreadable and has been reset.`);
    return { value: fallback, status: 'corrupt' };
  }
  let data = parsed.data;
  if (parsed.version < STORAGE_VERSION && migrate) {
    try {
      data = migrate(data, parsed.version);
    } catch {
      return { value: fallback, status: 'corrupt' };
    }
  } else if (parsed.version > STORAGE_VERSION) {
    // Saved by a newer app version; try to use it but validate strictly.
    console.warn(`[storage] "${key}" was saved by a newer version (${parsed.version}).`);
  }
  const valid = validate(data);
  if (valid === null) {
    console.warn(`[storage] "${key}" failed validation and has been reset.`);
    return { value: fallback, status: 'corrupt' };
  }
  lastWritten.set(key, JSON.stringify(valid));
  return { value: valid, status: 'restored', updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined };
}

/** Write a value in an envelope. Skips identical writes. Never throws. */
export function writeStorage<T>(key: string, data: T): WriteResult {
  const storage = getStorage();
  if (!storage) return { ok: false, error: 'unavailable', message: 'Your progress cannot be saved in this browser (private browsing may be turned on).' };
  let serializedData: string;
  try {
    serializedData = JSON.stringify(data);
  } catch {
    return { ok: false, error: 'unknown', message: 'Your progress could not be saved.' };
  }
  if (lastWritten.get(key) === serializedData && storage.getItem(key) != null) return { ok: true, skipped: true };
  const envelope = `{"version":${STORAGE_VERSION},"updatedAt":${JSON.stringify(new Date().toISOString())},"data":${serializedData}}`;
  try {
    storage.setItem(key, envelope);
    lastWritten.set(key, serializedData);
    return { ok: true };
  } catch (err) {
    const quota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED' || err.code === 22);
    return quota
      ? { ok: false, error: 'quota', message: 'There is no space left to save. Please delete some old saved estimates.' }
      : { ok: false, error: 'unknown', message: 'Your progress could not be saved.' };
  }
}

export function removeStorage(key: string): void {
  lastWritten.delete(key);
  try {
    getStorage()?.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Keys written by earlier versions of the app, removed when data is cleared. */
const LEGACY_KEYS = ['quadtricks_quotation_drafts'];

/** Remove every key this app owns. */
export function clearAllAppStorage(): void {
  for (const key of [...Object.values(STORAGE_KEYS), ...LEGACY_KEYS]) removeStorage(key);
}

/** Approximate bytes used by this app's keys (UTF-16 → 2 bytes per char). */
export function appStorageBytes(): number {
  const storage = getStorage();
  if (!storage) return 0;
  let total = 0;
  for (const key of Object.values(STORAGE_KEYS)) {
    const v = storage.getItem(key);
    if (v) total += (v.length + key.length) * 2;
  }
  return total;
}

/** Forget the write cache (used when another tab changed a key). */
export function invalidateWriteCache(key: string): void {
  lastWritten.delete(key);
}

/**
 * Debounced writer: coalesces rapid updates (typing, steppers) into one write.
 * Call flush() on page hide so nothing is lost.
 */
export function createDebouncedWriter<T>(key: string, delay = 300, onResult?: (r: WriteResult) => void) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: { value: T } | null = null;
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (pending) {
      const r = writeStorage(key, pending.value);
      pending = null;
      onResult?.(r);
    }
  };
  return {
    write(value: T) {
      pending = { value };
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    flush,
    cancel() {
      if (timer) clearTimeout(timer);
      timer = null;
      pending = null;
    },
  };
}
