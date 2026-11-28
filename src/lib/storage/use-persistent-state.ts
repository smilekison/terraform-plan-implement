"use client";
import { useEffect, useState } from "react";
import { readStoredValue, writeStoredValue } from "./persistent-state";
/** Hydration-safe local persistence; memory state remains usable when storage is blocked. */
export function usePersistentState<T>(key: string, initialValue: T, validate?: (value: unknown) => value is T): [T, (value: T | ((current: T) => T)) => void, boolean, boolean] {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);
  const [persisted, setPersisted] = useState(true);
  useEffect(() => {
    const result = readStoredValue(window.localStorage, key, initialValue, validate);
    setValue(result.value);
    setPersisted(result.status !== "invalid");
    setHydrated(true);
  // Callers should keep the initial value and validator stable for a given key.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => { if (hydrated) setPersisted(writeStoredValue(window.localStorage, key, value)); }, [key, value, hydrated]);
  return [value, setValue, hydrated, persisted];
}
