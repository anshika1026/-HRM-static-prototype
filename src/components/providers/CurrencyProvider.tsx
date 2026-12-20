'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CURRENCY_STORAGE_KEY, getActiveCurrency, setActiveCurrency, type CurrencyCode } from '@/lib/currency';

type CurrencyContextValue = {
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

function validCurrency(value: unknown): value is CurrencyCode {
  return value === 'USD' || value === 'INR';
}

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>('USD');

  useEffect(() => {
    let stored: unknown = null;
    try {
      stored = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    } catch {
      stored = null;
    }
    const next = validCurrency(stored) ? stored : 'USD';
    setActiveCurrency(next);
    setCurrencyState(next);
  }, []);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setActiveCurrency(next);
    setCurrencyState(next);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // The selected currency remains active for the current session.
    }
  }, []);

  const value = useMemo(() => ({ currency, setCurrency }), [currency, setCurrency]);

  return (
    <CurrencyContext.Provider value={value}>
      <div key={currency} className="contents">{children}</div>
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error('useCurrency must be used inside CurrencyProvider');
  return value;
}

export function currentCurrency(): CurrencyCode {
  return getActiveCurrency();
}
