import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { ProgressStore } from "../types/progress";
import { emptyStore, readStore, writeStore, type LoadNotice } from "./progressStore";

interface ProgressContextValue {
  store: ProgressStore;
  /** 純粋関数で次の状態を作って保存する */
  update: (fn: (s: ProgressStore) => ProgressStore) => void;
  reset: () => void;
  loadNotice: LoadNotice;
  dismissLoadNotice: () => void;
  saveFailed: boolean;
}

const Ctx = createContext<ProgressContextValue | null>(null);

function getStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(() => readStore(getStorage()));
  const [store, setStore] = useState<ProgressStore>(initial.store);
  const [loadNotice, setLoadNotice] = useState<LoadNotice>(initial.notice);
  const [saveFailed, setSaveFailed] = useState(false);

  const persist = useCallback((next: ProgressStore) => {
    if (!writeStore(getStorage(), next)) setSaveFailed(true);
  }, []);

  const update = useCallback(
    (fn: (s: ProgressStore) => ProgressStore) => {
      setStore((prev) => {
        const next = fn(prev);
        if (next !== prev) persist(next);
        return next;
      });
    },
    [persist],
  );

  const reset = useCallback(() => {
    const next = emptyStore();
    persist(next);
    setStore(next);
  }, [persist]);

  const value = useMemo(
    () => ({ store, update, reset, loadNotice, dismissLoadNotice: () => setLoadNotice(null), saveFailed }),
    [store, update, reset, loadNotice, saveFailed],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProgress(): ProgressContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useProgress は ProgressProvider の内側で使う");
  return v;
}
