import { createContext, useCallback, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { CalculatorState, CustomerDetails, Preferences, SavedEstimate } from '../types/app';
import { STORAGE_KEYS, clearAllAppStorage, type WriteResult } from '../utils/storage';
import {
  defaultCalculatorState,
  defaultPreferences,
  emptyCustomer,
  validateCalculatorState,
  validateCustomer,
  validatePreferences,
  validateSavedEstimates,
} from '../utils/validation';

export type SaveStatus = { state: 'idle' | 'saved' | 'error'; message?: string; at?: number };

interface AppStore {
  calculator: CalculatorState;
  setCalculator: Dispatch<SetStateAction<CalculatorState>>;
  customer: CustomerDetails;
  setCustomer: Dispatch<SetStateAction<CustomerDetails>>;
  savedEstimates: SavedEstimate[];
  setSavedEstimates: Dispatch<SetStateAction<SavedEstimate[]>>;
  preferences: Preferences;
  setPreferences: Dispatch<SetStateAction<Preferences>>;
  saveStatus: SaveStatus;
  /** True when a previous session's calculator was restored on load. */
  restoredSession: boolean;
  /** True when any stored data was unreadable and reset to defaults. */
  hadCorruptData: boolean;
  clearAllData: () => void;
}

const Ctx = createContext<AppStore | null>(null);

const emptyList = <T,>(): T[] => [];

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>({ state: 'idle' });
  const onWrite = useCallback((_key: string, r: WriteResult) => {
    if (r.ok) setSaveStatus((s) => (s.state === 'error' || !r.skipped ? { state: 'saved', at: Date.now() } : s));
    else setSaveStatus({ state: 'error', message: r.message, at: Date.now() });
  }, []);

  const [calculator, setCalculator, calcStatus] = useLocalStorage(STORAGE_KEYS.calculator, {
    validate: validateCalculatorState,
    fallback: defaultCalculatorState,
    onWrite,
  });
  const [customer, setCustomer, custStatus] = useLocalStorage(STORAGE_KEYS.customer, {
    validate: validateCustomer,
    fallback: emptyCustomer,
    delay: 500,
    onWrite,
  });
  const [savedEstimates, setSavedEstimates, savedStatus] = useLocalStorage<SavedEstimate[]>(STORAGE_KEYS.savedEstimates, {
    validate: validateSavedEstimates,
    fallback: emptyList,
    delay: 100,
    onWrite,
  });
  const [preferences, setPreferences, prefStatus] = useLocalStorage(STORAGE_KEYS.preferences, {
    validate: validatePreferences,
    fallback: defaultPreferences,
    delay: 100,
    onWrite,
  });

  const [restoredSession] = useState(() => calcStatus === 'restored' && calculator.serviceId !== null);
  const [hadCorruptData] = useState(() =>
    [calcStatus, custStatus, savedStatus, prefStatus].some((s) => s === 'corrupt'),
  );

  const clearAllData = useCallback(() => {
    clearAllAppStorage();
    setCalculator(defaultCalculatorState());
    setCustomer(emptyCustomer());
    setSavedEstimates([]);
    setPreferences(defaultPreferences());
  }, [setCalculator, setCustomer, setSavedEstimates, setPreferences]);

  const value = useMemo<AppStore>(
    () => ({
      calculator,
      setCalculator,
      customer,
      setCustomer,
      savedEstimates,
      setSavedEstimates,
      preferences,
      setPreferences,
      saveStatus,
      restoredSession,
      hadCorruptData,
      clearAllData,
    }),
    [calculator, setCalculator, customer, setCustomer, savedEstimates, setSavedEstimates, preferences, setPreferences, saveStatus, restoredSession, hadCorruptData, clearAllData],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppStore(): AppStore {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAppStore must be used inside AppStoreProvider');
  return ctx;
}
