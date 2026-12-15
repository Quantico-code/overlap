import { useEffect, useState } from "react";
import type { Dispatch, SetStateAction } from "react";

export function usePersistedState<T>(key: string, initial: () => T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return initial();
      return JSON.parse(raw) as T;
    } catch {
      return initial();
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be blocked or full. The app keeps working in memory.
    }
  }, [key, value]);

  return [value, setValue];
}
