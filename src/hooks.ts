import { useEffect, useState } from "react"

/** useState that mirrors its value into localStorage (per-device persistence). */
export function useStoredState<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : fallback
    } catch {
      return fallback
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage unavailable (private mode) — keep in memory only */
    }
  }, [key, value])
  return [value, setValue] as const
}
