import { R } from "../../gas/calculator.ts"
import { count, num, pick, section, fmt, time, type Tool, type Reading } from "../model.ts"
export const room: Tool = {
  sections: (v) => [
    section(
      "Room volume",
      [
        pick("mode", "Volume source", ["Free volume", "Grid dimensions"]),
        ...(v.mode === "Grid dimensions"
          ? [
              count("x", "Length in cells", 3, 1, 1000),
              count("y", "Width in cells", 3, 1, 1000),
              count("z", "Height in cells", 1, 1, 1000),
            ]
          : [num("volume", "Free gas volume", 8000, "L", 0.001)]),
      ],
      "Each empty grid cell holds 8,000 L. Use free volume for a partly filled room.",
    ),
    section("Current and target conditions", [
      num("pressure", "Current pressure", 0, "kPa"),
      num("temp", "Current temperature", 293.15, "K", 0.001),
      num("target", "Target pressure", 101.325, "kPa"),
      num("final", "Target temperature", 293.15, "K", 0.001),
    ]),
    section(
      "Supply",
      [
        { ...num("flow", "Net inflow (optional)", "", "mol/s"), optional: true },
        pick("ice", "Source", ["Piped gas", "Oxite", "Nitrice"]),
      ],
      "Measure the net gain in moles over a timed interval. Enter zero if flow has stalled.",
    ),
  ],
  solve(v) {
    const volume = v.mode === "Grid dimensions" ? +v.x * +v.y * +v.z * 8000 : +v.volume
    const start = (volume * +v.pressure) / (R * +v.temp),
      end = (volume * +v.target) / (R * +v.final)
    const delta = end - start,
      need = Math.abs(delta) < 1e-9 ? 0 : delta
    const rows: Reading[] = [
      ["Free volume", fmt(volume) + " L"],
      ["Current amount", fmt(start) + " mol"],
      ["Target amount", fmt(end) + " mol"],
    ]
    const advice: string[] = []
    if (need > 0) {
      if (+v.flow > 0) rows.push(["Estimated fill time", time(need / +v.flow)])
      else
        advice.push(
          v.flow === ""
            ? "Measure net inflow to estimate fill time."
            : "No net flow. Check the supply, vent mode, leaks and connected rooms.",
        )
      if (v.ice !== "Piped gas") {
        const n = Math.ceil(need / 25)
        rows.push(
          [v.ice + " required", fmt(n) + (n === 1 ? " unit" : " units")],
          ["Stacks of 50", fmt(Math.ceil(n / 50))],
          ["Pressure after whole units", fmt(((start + n * 25) * R * +v.final) / volume) + " kPa"],
        )
        advice.push(
          v.ice === "Oxite"
            ? "Each oxite adds 22.5 mol oxygen and 2.5 mol nitrogen. Check oxygen concentration before use."
            : "Each nitrice adds 22.5 mol nitrogen and 2.5 mol nitrous oxide. Filter before using as breathing gas.",
        )
        advice.push("Whole ice units can overshoot. Meter the last part from a separate tank.")
      }
    } else
      advice.push(
        need < 0
          ? "Recover the excess into storage. Check the target temperature before venting."
          : "The amount already matches the target at the selected final temperature.",
      )
    return {
      headline: need < 0 ? "Gas to remove" : need > 0 ? "Gas to add" : "Target met",
      value: fmt(Math.abs(need)) + " mol",
      rows,
      advice,
      warning: need < 0 || (need > 0 && v.flow !== "" && +v.flow === 0),
      formula:
        "Moles = pressure × volume ÷ (8.3144 × kelvin). Subtract current from target. Time assumes steady net flow and a uniform gas phase without reactions or losses.",
    }
  },
}
