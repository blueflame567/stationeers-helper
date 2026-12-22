import { test } from "node:test"
import assert from "node:assert/strict"
import { analyze, example, moveDeck, isPlan, missions, type Mission } from "../src/rocket/planner.ts"

test("mission templates pass equipment checks, reorder and persist", () => {
  for (const mission of Object.keys(missions) as Mission[]) {
    const p = example(mission)
    assert.ok(isPlan(JSON.parse(JSON.stringify(p))))
    assert.deepEqual(analyze(p, mission).warnings, [])
    assert.deepEqual(moveDeck(moveDeck(p, 0, 1), 1, 0), p)
  }
  assert.equal(isPlan({ crew: -5 }), false)
})
test("crew mass, tank multipliers and material counts", () => {
  const p = example("shuttle")
  const { hullMass, list, materials } = analyze(p, "shuttle")
  assert.equal(hullMass, 100 + 2 * 250 + 1200)
  assert.equal(list.find((r) => r.key === "ItemKitFuselage")?.n, 4)
  assert.equal(list.find((r) => r.key === "ItemKitRocketGasFuelTank")?.n, 5)
  assert.equal(materials.Steel, 4 * 20 + 15 + 5 * 10 + 5 + 10 + 5 + 10 + 5)
  p.crew = 2
  assert.match(analyze(p, "shuttle").warnings.join(), /Chair/)
})
test("orbital payload needs a bay in its section and a flight without passengers", () => {
  const p = example("orbit")
  p.decks[2].items.bay = 0
  p.crew = 1
  const text = analyze(p, "orbit").warnings.join()
  assert.match(text, /Payload Bay Large/)
  assert.match(text, /without passengers/)
})
test("fuel pairing, launch service kits and mining equipment", () => {
  const p = example("mining")
  p.engine = "pumpedLiquid"
  p.pad = true
  p.decks[2].items.drill = 0
  const { list, warnings } = analyze(p, "mining")
  assert.equal(list.find((r) => r.key === "ItemKitRocketDatalink")?.n, 2)
  assert.match(warnings.join(), /2 liquid tanks/)
  assert.match(warnings.join(), /drill head/)
})
