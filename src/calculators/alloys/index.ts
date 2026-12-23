import data from "../data.json" with { type: "json" }
const { recipes } = data
import { section, num, count, pick, opt, fmt, type Tool, type Reading, type Values } from "../model.ts"
function getRecipe(v: Values) {
  return recipes[Number(v.recipe)] ?? recipes[0]
}
const options = recipes.map((r, i) =>
  opt(
    String(i),
    r.name === "Steel" ? r.name + ("Carbon" in r.parts ? " · Carbon" : " · Hydrocarbon") : r.name,
  ),
)
export const alloys: Tool = {
  sections: (v) => {
    const r = getRecipe(v)
    return [
      section(
        "Recipe",
        [
          pick("recipe", "Alloy", options),
          count("target", "Desired output", 20, 1),
          pick("furnace", "Furnace", ["Furnace", "Advanced furnace"]),
          num("temp", "Chamber temperature", 1000, "K", 0.001),
          num("pressure", "Chamber pressure", 1500, "kPa"),
        ],
        "Enter current chamber readings. This checks fresh batches, without remelting or Forge bonuses.",
      ),
      section(
        "Available materials",
        [
          ...Object.keys(r.parts).map((key) => num("stock" + key, key + " available", 0, "units")),
          num("other", "Other reagents in furnace", 0, "units"),
        ],
        "Use refined reagent amounts. Set aside any surplus before loading the furnace.",
      ),
    ]
  },
  solve(v) {
    const r = getRecipe(v)
    const [low, high, min, max] = r.limits
    const ingredients = Object.entries(r.parts) as [string, number][]
    const batch = ingredients.some(([, n]) => n === 0.25) ? 4 : 2
    const yieldPer = batch * r.scale
    const target = Math.ceil(+v.target / yieldPer)
    const possible = Math.min(
      ...ingredients.map(([name, share]) => Math.floor(+v["stock" + name] / (batch * share))),
    )
    const advice: string[] = [],
      rows: Reading[] = []
    if (r.advanced && v.furnace === "Furnace") advice.push("Move this recipe to an advanced furnace.")
    if (+v.other > 0) advice.push("Clear unrelated reagents before loading this recipe.")
    for (const [key, share] of ingredients) {
      const needed = target * batch * share,
        delta = +v["stock" + key] - needed
      rows.push([
        key + " required",
        fmt(needed) +
          (delta > 0 ? " · " + fmt(delta) + " spare" : delta < 0 ? " · " + fmt(-delta) + " short" : ""),
      ])
      if (delta < 0) advice.push("Add " + fmt(-delta) + " " + key + " to the available stock.")
    }
    for (const [value, lo, hi, unit, verb] of [
      [+v.temp, low, high, "K", "temperature"],
      [+v.pressure, min, max, "kPa", "pressure"],
    ] as const) {
      rows.push([
        verb === "temperature" ? "Temperature" : "Pressure",
        fmt(lo) + "–" + fmt(hi) + " " + unit,
      ])
      if (value < lo || value > hi)
        advice.push(
          (value < lo ? "Raise " : "Lower ") +
            verb +
            " by at least " +
            fmt(value < lo ? lo - value : value - hi) +
            " " +
            unit +
            ".",
        )
    }
    rows.push(
      ["Requested batches", fmt(target)],
      ["Possible from stock", fmt(possible) + " batches"],
      ["Output per batch", fmt(yieldPer) + " units"],
    )
    const warning = !!advice.length
    if (!warning)
      advice.push("Conditions and stock match. Load only the required amounts in the ratio shown.")
    const spare = target * yieldPer - +v.target
    if (spare) advice.push("Whole batches produce " + fmt(spare) + " extra output.")
    return {
      headline: r.name + " · planned output",
      value: fmt(target * yieldPer) + " units",
      rows,
      advice,
      warning,
      formula:
        "Each whole batch uses " +
        batch +
        " units of feed in the recipe ratio. Output = input × " +
        r.scale +
        ". The scarcest ingredient limits the possible batches. Check conditions again after adding material.",
    }
  },
}
