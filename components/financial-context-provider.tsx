"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import {
  DEFAULT_FINANCIAL_CONTEXT,
  FINANCIAL_CONTEXT_CHANGE_EVENT,
  FINANCIAL_CONTEXT_STORAGE_KEY,
  resolveStoredFinanceContext,
} from "@/lib/finance/context";
import type { FinanceContext } from "@/types/finance";

type FinancialContextValue = {
  context: FinanceContext;
  setContext: (context: FinanceContext) => void;
};

const FinancialContext = createContext<FinancialContextValue | null>(null);

const getStoredContext = (): FinanceContext => {
  if (typeof window === "undefined") {
    return DEFAULT_FINANCIAL_CONTEXT;
  }

  const storedContext = window.localStorage.getItem(FINANCIAL_CONTEXT_STORAGE_KEY);
  return resolveStoredFinanceContext(storedContext);
};

export function FinancialContextProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const context = useSyncExternalStore(subscribeToFinancialContext, getStoredContext, getServerContext);

  const setContext = useCallback((nextContext: FinanceContext) => {
    window.localStorage.setItem(FINANCIAL_CONTEXT_STORAGE_KEY, nextContext);
    window.dispatchEvent(new Event(FINANCIAL_CONTEXT_CHANGE_EVENT));
  }, []);

  const value = useMemo(() => ({ context, setContext }), [context, setContext]);

  return <FinancialContext.Provider value={value}>{children}</FinancialContext.Provider>;
}

const getServerContext = (): FinanceContext => DEFAULT_FINANCIAL_CONTEXT;

const subscribeToFinancialContext = (onStoreChange: () => void) => {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  window.addEventListener("storage", onStoreChange);
  window.addEventListener(FINANCIAL_CONTEXT_CHANGE_EVENT, onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(FINANCIAL_CONTEXT_CHANGE_EVENT, onStoreChange);
  };
};

export function useFinancialContext() {
  const value = useContext(FinancialContext);

  if (!value) {
    throw new Error("useFinancialContext must be used inside FinancialContextProvider");
  }

  return value;
}

export function FinancialContextSwitch() {
  const { context, setContext } = useFinancialContext();
  const isPersonal = context === "personal";

  const toggleContext = () => setContext(isPersonal ? "business" : "personal");

  return (
    <div className="flex min-w-0 shrink items-center gap-1.5 text-[11px] sm:shrink-0 sm:gap-2 sm:text-sm" aria-label="Contexto financeiro ativo">
      <span className={context === "business" ? "hidden font-semibold text-foreground sm:inline" : "hidden text-muted-foreground sm:inline"}>Empresa</span>
      <button
        aria-checked={isPersonal}
        aria-label="Alternar contexto financeiro entre empresa e pessoal"
        className="relative h-11 w-16 shrink-0 overflow-hidden rounded-full border bg-muted transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:h-8 sm:w-20"
        onClick={toggleContext}
        role="switch"
        type="button"
      >
        <span
          className={`absolute left-1 top-2.5 size-5 rounded-full bg-primary shadow-sm transition-transform sm:top-1 sm:size-6 ${
            isPersonal ? "translate-x-9 sm:translate-x-12" : "translate-x-0"
          }`}
          aria-hidden="true"
        />
      </button>
      <span className={context === "personal" ? "hidden font-semibold text-foreground sm:inline" : "hidden text-muted-foreground sm:inline"}>Pessoal</span>
    </div>
  );
}
