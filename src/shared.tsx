import { useState, type CSSProperties, type ReactNode } from "react"
import { round } from "./physics/units"

export function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly T[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {options.map((opt) => (
        <button type="button" key={opt} aria-pressed={opt === value} onClick={() => onChange(opt)}>
          {opt}
        </button>
      ))}
    </div>
  )
}

export function Numeric({
  label,
  value,
  min = 0,
  max = 1e12,
  onChange,
  digits = 4,
  children,
  disabled = false,
}: {
  label: string
  value: number
  min?: number
  max?: number
  onChange: (n: number) => void
  digits?: number
  children: ReactNode
  disabled?: boolean
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const invalid =
    draft !== null && (!draft.trim() || !Number.isFinite(+draft) || +draft < min || +draft > max)
  return (
    <div className={"numeric" + (invalid ? " invalid" : "") + (disabled ? " calculated" : "")}>
      <input
        aria-label={label}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step="any"
        value={draft ?? round(value, digits)}
        readOnly={disabled}
        aria-invalid={invalid}
        onChange={(e) => {
          const str = e.currentTarget.value
          setDraft(str)
          if (str && Number.isFinite(+str) && +str >= min && +str <= max) onChange(+str)
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur()
        }}
      />
      {children}
      {invalid && (
        <span className="range-error" role="alert">
          Enter {round(min, digits)} to {max}
        </span>
      )}
    </div>
  )
}

export function Range({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  const pct = Math.min(100, Math.max(0, value * 100))
  return (
    <input
      type="range"
      className="range"
      aria-label={label}
      min={0}
      max={100}
      step={0.05}
      value={pct}
      style={{ "--progress": pct + "%" } as CSSProperties}
      onChange={(e) => onChange(+e.currentTarget.value / 100)}
    />
  )
}

export function useStored<T>(key: string, initial: T, validate: (v: unknown) => v is T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const v: unknown = JSON.parse(localStorage.getItem("stationeers:" + key) ?? "null")
      if (validate(v)) return v
    } catch {
      /* use defaults */
    }
    return initial
  })
  const [failed, setFailed] = useState(false)
  function update(next: T) {
    setValue(next)
    try {
      localStorage.setItem("stationeers:" + key, JSON.stringify(next))
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }
  return [value, update, failed] as const
}
