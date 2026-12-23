import { useEffect, useState } from "react"

export function readSnapshot<T>(key: string, validate: (v: unknown) => v is T): T | undefined {
  try {
    const value: unknown = JSON.parse(localStorage.getItem("stationeers:" + key) ?? "null")
    if (validate(value)) return value
  } catch {
    // Storage can be disabled or contain interrupted or obsolete saves.
  }
}

// Write related controls together so a reload cannot restore a partial calculation.
export function useSnapshot(key: string, value: unknown, onEdit?: () => void) {
  const [failed, setFailed] = useState(false)
  const data = JSON.stringify(value)
  const [initial] = useState(data)
  useEffect(() => {
    try {
      localStorage.setItem("stationeers:" + key, data)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [key, data])
  useEffect(() => {
    if (data !== initial) onEdit?.()
  }, [data, initial, onEdit])
  return failed
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

export function inRange(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && v >= min && v <= max
}
