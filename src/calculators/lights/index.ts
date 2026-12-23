import data from "../data.json" with { type: "json" }
const { crops } = data
import { section, num, count, preset, opt, fmt, seq, type Tool } from "../model.ts"
const labels = Object.entries(crops)
const names = ["Potato", "Tomato"]
// Split wrapping intervals at midnight, then integrate each span only once.
export function exposure(
  cycle: number,
  start: number,
  duration: number,
  strength: number,
  sunStart: number,
  sun: number,
) {
  const edges = [0, cycle, start, (start + duration) % cycle, sunStart, (sunStart + sun) % cycle].sort(
    (a, b) => a - b,
  )
  let light = 0,
    dark = 0
  for (let i = 1; i < edges.length; i++) {
    const t = (edges[i] + edges[i - 1]) / 2,
      span = edges[i] - edges[i - 1]
    const lamp = (t - start + cycle) % cycle < duration ? strength : 0
    const natural = (t - sunStart + cycle) % cycle < sun ? 1 : 0
    const level = Math.max(lamp, natural)
    if (level > 0.01) light += level * span
    else dark += span
  }
  return { light, dark }
}
export const lights: Tool = {
  sections: (v) => [
    section(
      "Light cycle",
      [
        num("cycle", "Day length", 1200, "s", 1, 86400),
        num("start", "Lamp start", 0, "s"),
        num("duration", "Lamp duration", 600, "s"),
        num("strength", "Lamp exposure", 100, "%", 0, 100),
        num("sunStart", "Other light starts", 0, "s"),
        num("sun", "Other full light", 0, "s"),
      ],
      "Enter start times from the beginning of a day. Use measured exposure at the tray. Overlapping light counts once.",
    ),
    section(
      "Shared circuit",
      [count("groups", "Crop groups", 2, 1, 8)],
      "Use base traits or override them with the plant’s actual requirements.",
    ),
    ...seq(v.groups, 2).map((i) => {
      const name = names[i - 1] ?? names[0],
        defaults = labels.find(([id]) => id === name)![1]
      return section("Crop " + i, [
        preset(
          "crop" + i,
          "Plant " + i,
          labels.map(([id, [l, d]]) =>
            opt(id, id.replace(/([a-z])([A-Z])/g, "$1 $2"), {
              ["light" + i]: String(l),
              ["dark" + i]: String(d),
            }),
          ),
          name,
        ),
        num("light" + i, "Light minimum " + i, defaults[0], "s"),
        num("dark" + i, "Dark minimum " + i, defaults[1], "s"),
      ])
    }),
  ],
  solve(v) {
    const c = +v.cycle
    if (+v.start >= c || +v.sunStart >= c || +v.duration > c || +v.sun > c)
      throw Error("Start times must be within the day. Durations cannot exceed one day.")
    const ids = seq(v.groups, 2)
    const light = Math.max(...ids.map((i) => +v["light" + i])),
      dark = Math.max(...ids.map((i) => +v["dark" + i]))
    const at = (t: number) => exposure(c, +v.start, t, +v.strength / 100, +v.sunStart, +v.sun)
    const current = at(+v.duration)
    function boundary(forLight: boolean) {
      let lo = 0,
        hi = c
      for (let n = 0; n < 48; n++) {
        const mid = (lo + hi) / 2,
          x = at(mid)
        if (forLight ? x.light < light - 1e-8 : x.dark >= dark - 1e-8) lo = mid
        else hi = mid
      }
      return forLight ? Math.ceil(lo) : Math.floor(hi)
    }
    const min = light === 0 || at(0).light >= light ? 0 : boundary(true),
      max = at(c).dark >= dark ? Math.floor(c) : boundary(false)
    const valid = min <= max && at(min).light >= light - 1e-7 && at(min).dark >= dark - 1e-7
    const advice: string[] = []
    for (const i of ids) {
      const name = v["crop" + i] === "Custom" ? "Crop " + i : v["crop" + i]
      if (current.light < +v["light" + i])
        advice.push(
          name + " needs " + fmt(+v["light" + i] - current.light) + " more full-light seconds.",
        )
      if (current.dark < +v["dark" + i])
        advice.push(name + " needs " + fmt(+v["dark" + i] - current.dark) + " more seconds of darkness.")
    }
    if (!valid)
      advice.push(
        light + dark > c
          ? "The crop requirements exceed a day. Check each crop and split incompatible groups."
          : "Check stray light, lamp intensity and start time. No shared whole-second timer fits these inputs.",
      )
    else if (advice.length)
      advice.push(
        "Set the lamp duration to " +
          fmt(Math.min(max, Math.max(min, Math.round(+v.duration)))) +
          " s at the selected start.",
      )
    else
      advice.push(
        "The timing budget fits. Check tray exposure, genetics and accumulated stress if growth remains slow.",
      )
    return {
      headline: "Estimated lamp duration",
      value: valid ? fmt(min) + "–" + fmt(max) + " s" : "No shared window",
      rows: [
        ["Full-light equivalent", fmt(current.light) + " s"],
        ["Time in darkness", fmt(current.dark) + " s"],
        ["Required light", fmt(light) + " s"],
        ["Required darkness", fmt(dark) + " s"],
      ],
      warning: !valid || current.light < light || current.dark < dark,
      advice,
      formula:
        "Count exposure above 1% as lit. Weight lit seconds by intensity and intersect the crop limits at the chosen start time. This daily budget does not simulate changing stress, traits or exposure history.",
    }
  },
}
