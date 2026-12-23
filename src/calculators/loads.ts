import { count, num, pick, preset, opt, seq, section, type Values } from "./model.ts"
export function loads(v: Values, peak: boolean) {
  const devices = { "Wall light": 50, "Grow light": 70, "Electric deep miner": 500, "Active vent": 100 }
  return [
    section(
      "Equipment",
      [count("groups", "Device groups", 2, 1, 8)],
      peak
        ? "Always-on loads count in both shifts. Put devices that never run together in separate shifts."
        : "Choose which devices run during each period. Duty is the share of that period spent running.",
    ),
    ...seq(v.groups, 2).map((i) => {
      const device = "device" + i,
        watts = "watts" + i
      return section("Load " + i, [
        preset(
          device,
          "Equipment " + i,
          Object.entries(devices).map(([name, w]) => opt(name, name, { [watts]: String(w) })),
          i === 1 ? "Wall light" : "Grow light",
        ),
        num(watts, "Watts each " + i, i === 1 ? 50 : 70, "W"),
        count("qty" + i, "Quantity " + i, i === 1 ? 3 : 2, 1),
        ...(peak
          ? [pick("shift" + i, "Runs in " + i, ["Always", "Shift A", "Shift B"])]
          : [
              pick("period" + i, "Runs during " + i, ["Day and night", "Day", "Night"]),
              num("duty" + i, "Duty " + i, 100, "%", 0, 100),
            ]),
      ])
    }),
  ]
}
export const groupPower = (v: Values, i: number) => +v["watts" + i] * +v["qty" + i]
