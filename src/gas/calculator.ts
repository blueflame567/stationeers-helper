import { gases } from "../physics/substances.ts"

export const R = 8.3144
export type State = { pressure: number; volume: number; moles: number; temperature: number }
export type Variable = keyof State
export function solve(target: Variable, state: State): State {
  const { pressure: p, volume: v, moles: n, temperature: t } = state
  const answer = {
    pressure: (n * R * t) / v,
    volume: (n * R * t) / p,
    moles: (p * v) / (R * t),
    temperature: (p * v) / (R * n),
  }[target]
  if (!Number.isFinite(answer) || answer <= 0) throw new RangeError("All inputs must be positive.")
  return { ...state, [target]: answer }
}
export type Ingredient = { id: string; parts: number }
export function composition(mix: Ingredient[], state: State) {
  const sum = mix.reduce((total, item) => total + item.parts, 0)
  if (!sum) return []
  return mix.map(({ id, parts }) => {
    const gas = gases.find((g) => g.id === id)!
    const ratio = parts / sum
    return {
      gas,
      ratio,
      moles: ratio * state.moles,
      partial: ratio * state.pressure,
      energy: ratio * state.moles * gas.heat * state.temperature,
    }
  })
}
