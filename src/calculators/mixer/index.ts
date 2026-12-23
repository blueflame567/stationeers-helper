import { gases } from "../../physics/substances.ts"
import { mixture, fractions, gasOptions, mixValues } from "../mixture.ts"
import { num, pick, section, fmt, transfer, type Tool } from "../model.ts"
export const mixer: Tool = {
  sections: () => [
    section("Target mixture", [
      pick("gas", "Target gas", gasOptions),
      num("percent", "Desired mole share", 21, "%", 0, 100),
      pick("precision", "Mixer control", ["Whole percent", "Exact setting"]),
    ]),
    ...["a", "b"].map((prefix, i) =>
      section(
        "Inlet " + (i + 1),
        [
          num(prefix + "temp", "Temperature " + (i + 1), i ? 293 : 310, "K", 0.001),
          ...mixture(prefix, "Inlet " + (i + 1) + " preset", i ? "nitrogen" : "oxygen"),
        ],
        "Choose a preset or expand to edit the mole amounts at this inlet.",
      ),
    ),
    section(
      "Outlet readings",
      [
        { ...num("pressure", "Outlet pressure", "", "kPa"), optional: true },
        { ...num("temp", "Outlet temperature", "", "K", 0.001), optional: true },
      ],
      "Optional for mixing. Supply measured outlet conditions to check pipe safety.",
    ),
  ],
  solve(v) {
    const a = fractions(v, "a"),
      b = fractions(v, "b"),
      x = a[v.gas],
      y = b[v.gas],
      target = +v.percent / 100
    const equal = Math.abs(x - y) < 1e-12
    if (target < Math.min(x, y) - 1e-12 || target > Math.max(x, y) + 1e-12)
      throw Error(
        "Unreachable target. These feeds can supply " +
          fmt(Math.min(x, y) * 100, 4) +
          "–" +
          fmt(Math.max(x, y) * 100, 4) +
          "%. Change an inlet mixture.",
      )
    const f = equal ? 0.5 : Math.min(1, Math.max(0, (target - y) / (x - y)))
    const exact = (100 * f * +v.atemp) / (f * +v.atemp + (1 - f) * +v.btemp)
    const dial = v.precision === "Whole percent" ? Math.round(exact) : exact
    const n1 = dial / +v.atemp,
      n2 = (100 - dial) / +v.btemp
    const out = Object.fromEntries(gases.map(({ id }) => [id, (a[id] * n1 + b[id] * n2) / (n1 + n2)]))
    const error = (out[v.gas] - target) * 100
    const parts = mixValues("p", out)
    return {
      headline: "Input 1 setting",
      value: fmt(dial, 6) + "%",
      meter: { label: "Input 1 by volume", fraction: dial / 100 },
      rows: [
        ["Exact setting", fmt(exact, 6) + "%"],
        ...gases
          .filter((g) => out[g.id] > 0)
          .map((g) => [g.name, fmt(out[g.id] * 100, 5) + "%"] as [string, string]),
        ["Target error", fmt(Math.abs(error) < 1e-10 ? 0 : error, 5) + " pp"],
      ],
      advice: [
        equal
          ? "Both feeds already have the target share. Any setting works. The example splits the molar flow equally."
          : Math.abs(error) > 1e-8
            ? "The dial rounds the setting. Use a logic writer with the exact setting to reduce the error."
            : "Connect the feeds in the order shown. Recheck if inlet temperatures change.",
      ],
      formula:
        "For each feed the molar flow is proportional to its dial share divided by temperature in kelvin. The colder feed supplies more moles per unit volume. Assumes steady gas feeds without reaction or condensation.",
      link: {
        text: "Check pipe safety",
        href: transfer("pipes", {
          ...parts,
          pmix: "Custom",
          pressure: v.pressure,
          temp: v.temp,
          cold: "",
        }),
      },
    }
  },
}
