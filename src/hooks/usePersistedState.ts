import { useEffect, useState } from 'react'

export function usePersistedState<T>(key: string, initial: () => T, override?: T): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    if (override !== undefined) return override
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null) return JSON.parse(raw) as T
    } catch { return initial() }
    return initial()
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Storage is optional. */ }
  }, [key, value])
  return [value, setValue]
}
