import { fmt } from "../physics/units.ts"
export { fmt }
export type Values = Record<string, string>
export type Option = { value: string; label: string; apply?: Values }
export type Field = {
  key: string
  label: string
  initial: string
  unit?: string
  min?: number
  max?: number
  integer?: boolean
  optional?: boolean
  options?: Option[]
}
export type Section = { title: string; fields: Field[]; note?: string }
export type Reading = [string, string]
export type Result = {
  headline: string
  value: string
  rows: Reading[]
  advice: string[]
  warning?: boolean
  formula: string
  link?: { text: string; href: string }
  meter?: { label: string; fraction: number }
}
export type Tool = { sections: (v: Values) => Section[]; solve: (v: Values) => Result }
export const section = (title: string, fields: Field[], note?: string): Section => ({
  title,
  fields,
  note,
})
export const num = (
  key: string,
  label: string,
  initial: number | string,
  unit = "",
  min = 0,
  max = 1e9,
  integer = false,
): Field => ({ key, label, initial: String(initial), unit, min, max, integer })
export const count = (key: string, label: string, initial: number, min = 0, max = 100000) =>
  num(key, label, initial, "", min, max, true)
export const opt = (value: string, label = value, apply?: Values): Option => ({ value, label, apply })
export function pick(key: string, label: string, options: (Option | string)[], initial?: string): Field {
  const items = options.map((o) => (typeof o === "string" ? opt(o) : o))
  return { key, label, initial: initial ?? items[0].value, options: items }
}
export function preset(key: string, label: string, options: Option[], initial?: string) {
  return pick(key, label, [...options, "Custom"], initial)
}
export function active(fields: Field[], draft: Values): Values {
  return Object.fromEntries(fields.map((f) => [f.key, draft[f.key] ?? f.initial]))
}
export function check(fields: Field[], v: Values) {
  for (const f of fields) {
    const raw = v[f.key]
    if (f.options) {
      if (!f.options.some((o) => o.value === raw)) return "Choose a valid " + f.label.toLowerCase() + "."
    } else if (raw === "" && f.optional) continue
    else if (
      !raw?.trim() ||
      !/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) ||
      !Number.isFinite(+raw) ||
      +raw < f.min! ||
      +raw > f.max! ||
      (f.integer && !Number.isInteger(+raw))
    ) {
      return (
        f.label +
        " needs " +
        (f.integer ? "a whole number" : "a value") +
        " between " +
        fmt(f.min!, 5) +
        " and " +
        fmt(f.max!) +
        " " +
        f.unit +
        "."
      )
    }
  }
}
export function calculate(tool: Tool, draft: Values) {
  const fields = tool.sections(draft).flatMap((s) => s.fields)
  const values = active(fields, draft)
  const error = check(fields, values)
  if (error) throw new Error(error)
  return tool.solve(values)
}
export const time = (s: number) => (s < 60 ? fmt(s) + " s" : fmt(s / 60) + " min")
export const transfer = (slug: string, values: Values) =>
  "/calculators/" + slug + "#v1=" + encodeURIComponent(JSON.stringify(values))
export const seq = (value: string | undefined, fallback: number, max = 8) =>
  Array.from(
    { length: Math.min(max, Math.max(1, Math.floor(Number(value ?? fallback) || 1))) },
    (_, i) => i + 1,
  )
