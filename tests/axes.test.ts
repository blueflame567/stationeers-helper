import { test } from "node:test"
import assert from "node:assert/strict"
import { axisWindow, fit, linearTicks, pressureTicks } from "../src/phase/axes.ts"

test("zoom centers on the probe and clamps at domain boundaries", () => {
  const t = axisWindow(200, 75, { factor: 4, center: 75 })
  assert.deepEqual([t.min, t.max], [50, 100])
  assert.equal(axisWindow(200, 0, { factor: 4, center: 0 }).min, 0)
  assert.equal(axisWindow(200, 199, { factor: 4, center: 75 }).max, 200)
  assert.deepEqual(linearTicks(0, 225, 9), [0, 25, 50, 75, 100, 125, 150, 175, 200, 225])
})
test("log and linear zoom round trip and retain readable grid marks", () => {
  for (const log of [true, false]) {
    for (const factor of [1, 2, 4, 8, 16, 32, 64]) {
      const p = axisWindow(60000, 101.325, { factor, center: 101.325 }, log)
      assert.ok(Math.abs(p.value(p.fraction(101.325)) - 101.325) < 1e-7)
      const ticks = pressureTicks(p, log)
      assert.ok(ticks.length >= 2 && ticks.every((v) => v >= p.min && v <= p.max))
    }
  }
  assert.deepEqual(
    pressureTicks(axisWindow(60000, 10, fit, true), true),
    [1, 10, 100, 1000, 10000, 60000],
  )
})
