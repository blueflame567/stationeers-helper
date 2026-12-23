import { test } from "node:test"
import assert from "node:assert/strict"
import { tools, incoming } from "../src/calculators/tools.ts"
import { calculate, type Values } from "../src/calculators/model.ts"
import { firstChange } from "../src/calculators/pipes/index.ts"
import { exposure } from "../src/calculators/lights/index.ts"
import { mixValues } from "../src/calculators/mixture.ts"
import { phaseAt, substances, gameBuild, boiling } from "../src/physics/substances.ts"
import data from "../src/calculators/data.json" with { type: "json" }
const run = (tool: string, v: Values = {}) => calculate(tools[tool], v)
test("night generation can cover a daytime shortfall if storage is sufficient", () => {
  const v = {
    source: "Measured averages",
    panels: "0",
    dayW: "100",
    nightW: "0",
    dark: "100",
    charge: "0",
  }
  assert.equal(run("power", v).warning, false)
  assert.equal(run("power", { ...v, capacity: "10" }).warning, true)
})
test("transfers respect day and night shifts and reject altered device presets", () => {
  const hash = new URL(
    run("power", { period1: "Day", period2: "Night" }).link!.href,
    "https://example.test",
  ).hash
  const v = incoming("circuits", hash)!
  assert.equal(run("circuits", v).value, "150 W")
  assert.throws(() =>
    incoming("circuits", "#v1=" + encodeURIComponent(JSON.stringify({ ...v, watts1: "123" }))),
  )
})
const row = (tool: string, v: Values, key: string) => Object.fromEntries(run(tool, v).rows)[key]
test("all eight tools match the game snapshot and reject missing readings", () => {
  assert.equal(data.build, gameBuild)
  assert.equal(Object.keys(tools).length, 8)
  for (const tool of Object.values(tools)) {
    const first = tool
      .sections({})
      .flatMap((g) => g.fields)
      .find((f) => !f.options && !f.optional)!
    assert.throws(() => calculate(tool, { [first.key]: "" }))
    assert.throws(() => calculate(tool, { [first.key]: "Infinity" }))
    assert.ok(calculate(tool, {}).value)
  }
})
test("room fill uses both temperatures, net flow, whole ice and vacuum", () => {
  const v = { volume: "1000", target: "24.9432", final: "300", flow: "2", ice: "Oxite" }
  assert.equal(run("room", v).value, "10 mol")
  assert.equal(row("room", v, "Estimated fill time"), "5 s")
  assert.equal(row("room", v, "Oxite required"), "1 unit")
  assert.equal(run("room", { ...v, pressure: v.target, temp: "150" }).headline, "Gas to remove")
  assert.equal(run("room", { ...v, pressure: v.target, temp: "300" }).headline, "Target met")
  assert.match(run("room", { ...v, flow: "0" }).advice[0], /No net flow/)
  assert.equal(
    row("room", { mode: "Grid dimensions", x: "1", y: "1", z: "1" }, "Free volume"),
    "8,000 L",
  )
})
test("pipe path checks analytic crossings against independent temperature sweeps", () => {
  for (const s of substances.filter((s) => !s.liquidOnly))
    for (const p of [0, 6.29, 6.3, 101, 620, 2000, 50000])
      for (const sealed of [false, true]) {
        const c = firstChange(s, 600, 1, p, sealed)
        let sampled = 0
        for (let k = 600; k >= 1; k -= 0.125)
          if (phaseAt(s, k, sealed ? (p * k) / 600 : p) !== "Gas") {
            sampled = k
            break
          }
        if (sampled)
          assert.ok(
            c && c.k >= sampled - 1e-7 && c.k - sampled < 0.126,
            s.name + " " + p + " " + sealed + " " + sampled + " " + c?.k,
          )
        else if (c)
          assert.ok(
            phaseAt(s, c.k, c.p) !== "Gas" ||
              phaseAt(s, c.k - 1e-6, sealed ? (p * (c.k - 1e-6)) / 600 : p) !== "Gas",
          )
      }
  const o = substances[0],
    k = boiling(o, 101.325)!
  assert.equal(firstChange(o, k, k, 101.325, false), null)
  assert.equal(run("pipes", { ...mixValues("p", { helium: 1 }) }).value, "No crossing")
  assert.equal(run("pipes", { pressure: "0" }).value, "Vacuum")
  assert.throws(() => run("pipes", { liquid: "Liquid or ice present" }), /Separate/)
  assert.equal(run("pipes").warning, true)
  assert.equal(run("pipes", { cold: "290" }).warning, undefined)
})
test("temperature compensation, mixed inlets, swapped feeds and unreachable targets", () => {
  const v = { atemp: "600", btemp: "300", percent: "50", precision: "Exact setting" }
  assert.equal(run("mixer", v).value, "66.666667%")
  assert.equal(run("mixer", { ...v, atemp: "300" }).value, "50%")
  assert.equal(row("mixer", v, "Oxygen"), "50%")
  assert.equal(
    run("mixer", {
      ...v,
      ...mixValues("a", { nitrogen: 1 }),
      ...mixValues("b", { oxygen: 1 }),
      atemp: "300",
      btemp: "600",
    }).value,
    "33.333333%",
  )
  assert.throws(
    () => run("mixer", { ...v, ...mixValues("a", { oxygen: 1, nitrogen: 9 }) }),
    /Unreachable/,
  )
  assert.equal(run("mixer", { ...v, ...mixValues("a", { oxygen: 1, nitrogen: 1 }) }).value, "100%")
  assert.throws(() => run("mixer", mixValues("a", {})))
})
test("power distinguishes short charge, storage shortage, no drain and underproduction", () => {
  const v = {
    source: "Measured averages",
    capacity: "60",
    charge: "80",
    nightW: "100",
    dayW: "0",
    night: "600",
  }
  assert.equal(row("power", v, "Time short"), "2 min")
  assert.match(run("power", v).advice[0], /large enough/)
  assert.match(run("power", { ...v, capacity: "48" }).advice[0], /add 1/)
  assert.equal(run("power", { ...v, charge: "100" }).warning, false)
  assert.equal(run("power", { ...v, dark: "150" }).value, "No drain")
  assert.equal(run("power", { ...v, charge: "0" }).value, "0 s")
  assert.match(run("power", { ...v, charge: "100", panels: "0" }).advice[0], /daytime/)
  assert.equal(run("power", v).link, undefined)
})
test("staggered peaks, exact cable limit and transformer caps", () => {
  const v = { watts1: "600", watts2: "600", qty1: "1", qty2: "1", limit: "1200" }
  assert.equal(run("circuits", v).value, "1,200 W")
  assert.match(run("circuits", v).advice[0], /Exactly/)
  assert.equal(run("circuits", { ...v, shift1: "Shift A", shift2: "Shift B" }).value, "600 W")
  assert.match(run("circuits", { ...v, limit: "1199" }).advice[0], /overload/)
  assert.match(run("circuits", { ...v, source: "Transformer", setting: "500" }).advice[0], /transformer/)
})
test("all alloy recipes honor output scales, ingredients, equipment and inclusive limits", () => {
  assert.equal(data.recipes.length, 11)
  for (const [i, r] of data.recipes.entries()) {
    const [t, u, p, q] = r.limits
    const v = {
      recipe: String(i),
      target: String(4 * r.scale),
      temp: String(t),
      pressure: String(p),
      furnace: "Advanced furnace",
      ...Object.fromEntries(
        Object.entries(r.parts).map(([key, value]) => ["stock" + key, String(4 * value)]),
      ),
    }
    assert.equal(run("alloys", v).warning, false)
    assert.equal(run("alloys", { ...v, temp: String(u), pressure: String(q) }).warning, false)
    assert.equal(run("alloys", { ...v, temp: String(u + 1) }).warning, true)
    assert.equal(run("alloys", { ...v, pressure: String(p - 1) }).warning, true)
    assert.equal(run("alloys", { ...v, furnace: "Furnace" }).warning, r.advanced)
    assert.equal(run("alloys", { ...v, other: "1" }).warning, true)
  }
  assert.match(run("alloys", { recipe: "1" }).advice.join(" "), /Hydrocarbon/)
  assert.equal(
    row("alloys", { target: "5", stockIron: "7", stockCarbon: "2" }, "Iron required"),
    "6 · 1 spare",
  )
})
test("mining sample scale, exact processing and stopped machines", () => {
  const v = { ore: "12", elapsed: "60", sample: "All miners", machines: "2", batch: "5" }
  assert.equal(row("mining", v, "Machines needed"), "3")
  assert.equal(row("mining", v, "Backlog growth"), "2 / min")
  assert.equal(row("mining", { ...v, sample: "Per miner" }, "Incoming dirty ore"), "36 / min")
  assert.equal(run("mining", { ...v, batch: "6" }).warning, false)
  assert.equal(run("mining", { ...v, batch: "0" }).value, "0 / min")
  assert.equal(run("mining", { ...v, ore: "0" }).warning, true)
})
test("crop windows account for midnight, overlap, exposure and incompatible crops", () => {
  assert.deepEqual(exposure(1200, 1100, 200, 1, 0, 300), { light: 400, dark: 800 })
  assert.equal(run("lights", { groups: "1", light1: "700", dark1: "400" }).value, "700–800 s")
  assert.equal(run("lights", { groups: "1", light1: "700", dark1: "500" }).value, "700–700 s")
  assert.equal(run("lights", { light1: "0", dark1: "1100" }).value, "No shared window")
  assert.equal(run("lights", { strength: "1" }).warning, true)
  assert.equal(run("lights", { groups: "1", strength: "50" }).value, "600–1,000 s")
  assert.equal(run("lights", { groups: "1", duration: "300" }).warning, false)
})
test("transfer validation preserves measurements and rejects corrupt, incomplete or out of range data", () => {
  for (const [origin, dest] of [
    ["power", "circuits"],
    ["mixer", "pipes"],
  ]) {
    const hash = new URL(run(origin).link!.href, "https://example.test").hash
    const data = incoming(dest, hash)!
    assert.ok(data)
    if (dest === "pipes") assert.throws(() => run(dest, data), /pressure/i)
    else assert.equal(run(dest, data).value, "290 W")
  }
  for (const hash of [
    "#v2=test",
    "#v1=%",
    "#v1={}",
    "#v1=" + encodeURIComponent(JSON.stringify({ groups: "99" })),
  ])
    assert.throws(() => incoming("circuits", hash))
})
