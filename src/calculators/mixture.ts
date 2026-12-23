import { gases } from "../physics/substances.ts"
import data from "./data.json" with { type: "json" }
const { worlds } = data
import { num, opt, preset, type Values } from "./model.ts"
const names: Values = {
  Oxygen: "oxygen",
  Nitrogen: "nitrogen",
  Hydrogen: "hydrogen",
  CarbonDioxide: "co2",
  Pollutant: "pollutant",
  HydrochloricAcid: "acid",
  Volatiles: "methane",
}
export const gasOptions = gases.map((g) => opt(g.id, g.name))
export const mixtureKeys = (prefix: string) => gases.map((g) => prefix + g.id)
export function mixValues(prefix: string, mix: Record<string, number>) {
  return Object.fromEntries(gases.map((g) => [prefix + g.id, String(mix[g.id] ?? 0)]))
}
export function mixture(prefix: string, label: string, initial: string) {
  const options = [
    ...gases.map((g) => opt(g.id, g.name, mixValues(prefix, { [g.id]: 1 }))),
    opt("air", "Air · 21% O₂", mixValues(prefix, { oxygen: 21, nitrogen: 79 })),
    ...Object.entries(worlds).map(([world, parts]) =>
      opt(
        world,
        world + " atmosphere",
        mixValues(prefix, Object.fromEntries(Object.entries(parts).map(([id, n]) => [names[id], n]))),
      ),
    ),
  ]
  const defaults = options.find((o) => o.value === initial)!.apply!
  return [
    preset(prefix + "mix", label, options, initial),
    ...gases.map((g) => num(prefix + g.id, g.name, defaults[prefix + g.id], "parts")),
  ]
}
export function fractions(v: Values, prefix: string) {
  const sum = mixtureKeys(prefix).reduce((n, k) => n + Number(v[k]), 0)
  if (!(sum > 0)) throw Error("Enter a positive amount for at least one gas in each mixture.")
  return Object.fromEntries(gases.map((g) => [g.id, +v[prefix + g.id] / sum]))
}
