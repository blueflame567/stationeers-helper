import { loads, groupPower } from "../loads.ts"
import {
  section,
  num,
  count,
  pick,
  preset,
  opt,
  fmt,
  seq,
  time,
  transfer,
  type Tool,
  type Values,
  type Reading,
} from "../model.ts"
export const power: Tool = {
  sections: (v) => [
    section("Battery bank", [
      preset(
        "battery",
        "Station battery",
        [
          opt("Small", "Small", { capacity: "1800" }),
          opt("Medium", "Medium", { capacity: "3600" }),
          opt("Large", "Large", { capacity: "9000.001" }),
        ],
        "Medium",
      ),
      num("capacity", "Capacity each", 3600, "kJ", 0.001),
      count("banks", "Batteries", 1, 1),
      num("charge", "Charge at dusk", 75, "%", 0, 100),
    ]),
    section(
      "Generation",
      [
        num("day", "Daylight", 600, "s", 0.001),
        num("night", "Darkness", 600, "s", 0.001),
        count("panels", "Solar panels", 2),
        num("output", "Day average per panel", 250, "W"),
        num("extra", "Other daytime supply", 0, "W"),
        num("dark", "Night supply", 0, "W"),
      ],
      "Use measured averages for your world and panel tracking. The starting values are examples.",
    ),
    section("Consumption", [
      pick("source", "Load source", ["Equipment list", "Measured averages"]),
      ...(v.source === "Measured averages"
        ? [num("dayW", "Day load", 500, "W"), num("nightW", "Night load", 350, "W")]
        : []),
    ]),
    ...(v.source === "Measured averages" ? [] : loads(v, false)),
  ],
  solve(v) {
    const equipment = v.source === "Equipment list"
    const copy: Values = { groups: v.groups }
    let day = 0,
      night = 0
    if (equipment) {
      for (const i of seq(v.groups, 2)) {
        const avg = (groupPower(v, i) * +v["duty" + i]) / 100
        if (v["period" + i] !== "Night") day += avg
        if (v["period" + i] !== "Day") night += avg
        for (const key of ["watts", "device", "qty"]) copy[key + i] = v[key + i]
        copy["shift" + i] =
          v["period" + i] === "Day" ? "Shift A" : v["period" + i] === "Night" ? "Shift B" : "Always"
      }
    } else {
      day = +v.dayW
      night = +v.nightW
    }
    const bank = +v.capacity * 1000 * +v.banks,
      charge = (bank * +v.charge) / 100,
      drain = night - +v.dark,
      need = Math.max(0, drain * +v.night)
    const surplus = (+v.output * +v.panels + +v.extra - day) * +v.day
    const shortage = Math.max(0, need - charge)
    const nightSurplus = Math.max(0, -drain * +v.night)
    const gap = Math.max(0, need - surplus - nightSurplus)
    const daytimeShortage = Math.max(0, -surplus - Math.min(bank, charge + nightSurplus))
    const rows: Reading[] = [
      ["Day / night demand", fmt(day) + " / " + fmt(night) + " W"],
      ["Charge at dusk", fmt(charge / 1000) + " kJ"],
      ["Night energy needed", fmt(need / 1000) + " kJ"],
      ["Daytime balance", fmt(surplus / 1000) + " kJ"],
      ["Full bank capacity", fmt(bank / 1000) + " kJ"],
    ]
    const advice: string[] = []
    if (need > bank)
      advice.push(
        "At full charge, add " +
          Math.ceil((need - bank) / (+v.capacity * 1000)) +
          " matching batteries or cut night demand by " +
          fmt((need - bank) / +v.night) +
          " W.",
      )
    else if (shortage)
      advice.push(
        "The bank is large enough. Start at " +
          fmt((100 * need) / bank) +
          "% charge or more. Check charging limits and daylight use.",
      )
    if (shortage) rows.push(["Time short", time(shortage / drain)])
    if (daytimeShortage)
      advice.push(
        "At dawn the bank cannot cover the daytime deficit. Add at least " +
          fmt(daytimeShortage / +v.day) +
          " W of daytime supply to get through daylight.",
      )
    if (gap)
      advice.push(
        "Gain " +
          fmt(gap / +v.day) +
          " W of daytime generation to balance daily use" +
          (+v.output > 0
            ? " (about " + Math.ceil(gap / (+v.day * +v.output)) + " more panels at this average)."
            : "."),
      )
    if (!advice.length)
      advice.push("Your measured supply covers this cycle. Reserve charge for storms and peaks.")
    return {
      headline: "Estimated night runtime",
      value: drain > 0 ? time(charge / drain) : "No drain",
      rows,
      warning: !!(shortage || gap || daytimeShortage),
      advice,
      meter: { label: "Night covered at dusk", fraction: need ? Math.min(1, charge / need) : 1 },
      formula:
        "Energy = net watts × seconds. Charging surplus is compared with one night of drain. Assumes steady averages, ideal storage and no network limits.",
      link: equipment
        ? { text: "Check peak circuit loads", href: transfer("circuits", copy) }
        : undefined,
    }
  },
}
