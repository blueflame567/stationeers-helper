import { loads, groupPower } from "../loads.ts"
import { section, num, pick, opt, preset, fmt, seq, type Tool } from "../model.ts"
export const circuits: Tool = {
  sections: (v) => [
    section(
      "Supply and wiring",
      [
        preset("cable", "Weakest cable", [
          opt("Standard", "Standard", { limit: "5000" }),
          opt("Heavy", "Heavy", { limit: "100000" }),
        ]),
        num("limit", "Cable rating", 5000, "W", 0.001),
        pick("source", "Feed", ["Direct", "Transformer"]),
        ...(v.source === "Transformer"
          ? [
              preset("size", "Transformer", [
                opt("Small", "Small", { setting: "5000" }),
                opt("Medium", "Medium", { setting: "25000" }),
                opt("Large", "Large", { setting: "50000" }),
              ]),
              num("setting", "Output limit", 5000, "W"),
            ]
          : []),
      ],
      "Check one branch at a time. Use the transformer’s actual dial setting and confirm peak watts for each load.",
    ),
    ...loads(v, true),
  ],
  solve(v) {
    let a = 0,
      b = 0
    for (const i of seq(v.groups, 2)) {
      const w = groupPower(v, i)
      if (v["shift" + i] !== "Shift B") a += w
      if (v["shift" + i] !== "Shift A") b += w
    }
    const peak = Math.max(a, b),
      limit = +v.limit,
      feed = v.source === "Transformer" ? +v.setting : Infinity
    const delivered = Math.min(peak, feed),
      advice: string[] = []
    if (peak > feed)
      advice.push(
        "The transformer caps delivery. Move or stagger " +
          fmt(peak - feed) +
          " W of demand. Check the cable rating before increasing the setting.",
      )
    if (delivered > limit)
      advice.push(
        "Possible overload. Move at least " +
          fmt(peak - limit) +
          " W off the busiest shift or upgrade every undersized segment.",
      )
    else if (peak > limit)
      advice.push(
        "The transformer limits this branch now. Full demand exceeds the cable rating by " +
          fmt(peak - limit) +
          " W.",
      )
    else if (peak === limit)
      advice.push("Exactly at the cable rating. Leave headroom for devices starting together.")
    else if (!advice.length)
      advice.push(
        "The selected shifts fit this branch. Check upstream loads and actual start-up peaks separately.",
      )
    return {
      headline: "Peak requested",
      value: fmt(peak) + " W",
      meter: { label: "Peak delivery vs cable", fraction: delivered / limit },
      rows: [
        ["Shift A", fmt(a) + " W"],
        ["Shift B", fmt(b) + " W"],
        ["Delivery ceiling", fmt(delivered) + " W"],
        [
          limit < delivered ? "Above cable limit" : "Cable headroom",
          fmt(Math.abs(limit - delivered)) + " W",
        ],
      ],
      warning: peak >= limit || peak > feed,
      advice,
      formula:
        "Peak = larger simultaneous group plus always-on loads. Cable overload requires actual delivered power above its rating. A transformer can limit delivery even when the wire has spare capacity.",
    }
  },
}
