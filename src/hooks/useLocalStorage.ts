import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import {
  createDebouncedWriter,
  invalidateWriteCache,
  readStorage,
  type Migration,
  type ReadResult,
  type Validator,
  type WriteResult,
} from '../utils/storage';

export interface PersistOptions<T> {
  validate: Validator<T>;
  fallback: () => T;
  migrate?: Migration;
  /** Debounce in ms (default 300). */
  delay?: number;
  onWrite?: (key: string, result: WriteResult) => void;
}

/**
 * React state that is automatically restored from and saved to localStorage.
 * - Restores (and validates) synchronously on first render.
 * - Saves on every change, debounced, and flushes when the page is hidden.
 * - Syncs between open tabs through the `storage` event.
 */
export function useLocalStorage<T>(
  key: string,
  { validate, fallback, migrate, delay = 300, onWrite }: PersistOptions<T>,
): [T, Dispatch<SetStateAction<T>>, ReadResult<T>['status']] {
  const initial = useRef<ReadResult<T> | null>(null);
  if (initial.current === null) initial.current = readStorage(key, validate, fallback(), migrate);
  const [value, setValue] = useState<T>(initial.current.value);

  const onWriteRef = useRef(onWrite);
  onWriteRef.current = onWrite;
  const writer = useRef(createDebouncedWriter<T>(key, delay, (r) => onWriteRef.current?.(key, r)));
  const skipNextWrite = useRef(true); // the restored value is already stored

  useEffect(() => {
    if (skipNextWrite.current) {
      skipNextWrite.current = false;
      return;
    }
    writer.current.write(value);
  }, [value]);

  useEffect(() => {
    const w = writer.current;
    const flush = () => w.flush();
    const onVisibility = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
      flush();
    };
  }, []);

  // Cross-tab sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key || e.storageArea !== window.localStorage) return;
      invalidateWriteCache(key);
      const next = readStorage(key, validate, fallback(), migrate);
      skipNextWrite.current = true;
      setValue(next.value);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key, validate, fallback, migrate]);

  const set: Dispatch<SetStateAction<T>> = useCallback((action) => setValue(action), []);
  return [value, set, initial.current.status];
}
