import { armstrong, phaseAt, substances, type Substance } from "../../physics/substances.ts"
import { mixture, fractions } from "../mixture.ts"
import { num, pick, section, fmt, type Tool } from "../model.ts"

// Each pressure bound or phase equality splits the cooling path into constant-phase intervals.
export function firstChange(s: Substance, hot: number, cold: number, p: number, sealed: boolean) {
  if (!p) return null
  const slope = p / hot
  const pressure = (k: number) => (sealed ? k * slope : p)
  const at = (k: number) => phaseAt(s, k, pressure(k))
  const root = sealed ? (slope / s.a) ** (1 / (s.b - 1)) : (p / s.a) ** (1 / s.b)
  const points = [
    hot,
    cold,
    s.freeze,
    s.critical,
    root,
    ...(sealed ? [armstrong / slope, s.min / slope, s.max / slope] : []),
  ]
    .filter((k) => k >= cold && k <= hot)
    .sort((a, b) => b - a)
  for (const [i, k] of points.entries()) {
    const next = points[i + 1]
    const state = at(k) !== "Gas" ? at(k) : next < k ? at((k + next) / 2) : "Gas"
    if (state !== "Gas") return { s, k, p: pressure(k), state }
  }
  return null
}
export const pipes: Tool = {
  sections: () => [
    section(
      "Cooling path",
      [
        pick("mode", "Pipe type", ["Sealed", "Regulated"]),
        num("pressure", "Total gas pressure", 1000, "kPa"),
        num("temp", "Current temperature", 300, "K", 0.001),
        num("cold", "Expected low", 195, "K", 0.001),
        pick("liquid", "Current contents", ["Gas only", "Liquid or ice present"]),
      ],
      "Sealed lines cool at fixed volume. Regulated lines hold a fixed pressure.",
    ),
    section(
      "Gas composition",
      mixture("p", "Mixture preset", "Mars"),
      "Use relative mole amounts. World presets describe the starting atmosphere, not the pressure inside the line.",
    ),
  ],
  solve(v) {
    const hot = +v.temp,
      cold = +v.cold,
      p = +v.pressure,
      sealed = v.mode === "Sealed"
    if (cold > hot) throw Error("Expected low must be at or below the current temperature.")
    if (v.liquid !== "Gas only")
      throw Error(
        "Separate the liquid or ice and remeasure the gas. This check starts with a gas-only line.",
      )
    const mix = fractions(v, "p")
    const components = substances.filter((s) => mix[s.id] > 0)
    const changes = (low: number) =>
      components
        .map((s) => firstChange(s, hot, low, p, sealed))
        .filter((c) => c !== null)
        .sort((a, b) => b.k - a.k)
    const list = changes(cold),
      first = list[0]
    const formula =
      "The game checks each gas at total pressure. Sealed pressure = initial pressure × T ÷ initial T. Regulated pressure stays fixed. Stop at the first phase change. This cannot predict liquid quantity, reactions, damage or time to failure."
    if (!first)
      return {
        headline: "Cooling check",
        value: p ? "No crossing" : "Vacuum",
        rows: [
          ["Low temperature", fmt(cold) + " K"],
          ["Final pressure", fmt(sealed ? (p * cold) / hot : p) + " kPa"],
        ],
        advice: [
          !p
            ? "There is no gas at zero pressure."
            : !components.length
              ? "Helium has no condensation curve in this build."
              : "No phase boundary on this path. If pipes still fail, check pre-existing liquid and pressure limits.",
        ],
        formula,
      }
    const ties = list.filter((c) => Math.abs(c.k - first.k) < 1e-7)
    const floor = Math.min(hot, Math.ceil(first.k * 100 + 1) / 100)
    const link = {
      text: "View " + first.s.name + " boundary",
      href: "/?gas=" + first.s.id + "&k=" + first.k + "&p=" + first.p,
    }
    const advice =
      first.k === hot && phaseAt(first.s, hot, p) !== "Gas"
        ? [
            "The current readings already allow a phase change. Isolate the line, check for liquid or ice and measure again before cooling.",
          ]
        : [
            "Keep the line at " +
              fmt(floor) +
              " K or warmer. Raise the planned low by " +
              fmt(floor - cold) +
              " K and check insulation or heater controls.",
          ]
    let lo = 0,
      hi = p
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2
      if (components.some((s) => firstChange(s, hot, cold, mid, sealed))) hi = mid
      else lo = mid
    }
    const adjusted = Math.floor(lo * 1000) / 1000
    if (adjusted > 0 && !components.some((s) => firstChange(s, hot, cold, adjusted, sealed)))
      advice.push(
        "For a fresh gas-only line at " +
          fmt(hot) +
          " K, lower the starting pressure to " +
          fmt(adjusted, 3) +
          " kPa or less to reach the planned low.",
      )
    return {
      headline:
        first.k === hot && phaseAt(first.s, hot, p) !== "Gas"
          ? "Already outside gas range"
          : "First phase change",
      value: fmt(first.k, 3) + " K",
      warning: true,
      rows: [
        ...ties.map(
          (c) => [c.s.name, c.state === "Solid" ? "Freezing" : "Condensation"] as [string, string],
        ),
        ["Pressure at check", fmt(first.p, 3) + " kPa"],
        ["Planned low", fmt(cold) + " K"],
      ],
      advice,
      formula,
      link,
    }
  },
}
