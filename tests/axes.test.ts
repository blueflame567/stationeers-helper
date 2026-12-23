import { test } from "node:test"
import assert from "node:assert/strict"
import { axisWindow, fit, linearTicks, pressureTicks } from "../src/phase/axes.ts"
import { snapToBoundary, visibleIntersections } from "../src/phase/snap.ts"
import { substances, saturation } from "../src/physics/substances.ts"

test("snap uses the exact visible boundaries on linear and log charts", () => {
  const s = substances[0]
  const x = axisWindow(225, 140, fit)
  for (const log of [true, false]) {
    const y = axisWindow(7000, 100, fit, log)
    const snap = (k: number, p: number) => snapToBoundary([s], { k, p }, x, y, 800, 400).point
    assert.deepEqual(snap(20, 6.4), { k: 20, p: 6.3 })
    assert.equal(snap(56, 500).k, s.freeze)
    assert.equal(snap(s.critical + 1, 6900).k, s.critical)
    const result = snap(120, saturation(s, 120) + 5)
    assert.equal(result.p, saturation(s, result.k))
    assert.ok(Math.abs(result.k - 120) < 1)
    const off = axisWindow(225, 210, { factor: 16, center: 210 })
    assert.deepEqual(snapToBoundary([s], { k: 210, p: 100 }, off, y, 800, 400).point, { k: 210, p: 100 })
  }
})

test("comparison snapping chooses the nearest visible line and preserves ties", () => {
  const [oxygen, nitrogen, co2] = substances
  const selected = [oxygen, nitrogen]
  const x = axisWindow(275, 140, fit)
  for (const log of [true, false]) {
    const y = axisWindow(7000, 100, fit, log)
    const snap = (k: number, p: number) => snapToBoundary(selected, { k, p }, x, y, 800, 400)
    assert.equal(snap(40, 3000).substance, nitrogen)
    assert.equal(snap(56, 3000).substance, oxygen)
    assert.equal(snap(20, 6.3).substance, oxygen)
    assert.equal(snap(150, saturation(nitrogen, 150)).substance, nitrogen)
    const crossings = visibleIntersections(selected, x, y)
    assert.equal(crossings.length, 2)
    const vapor = crossings.find((c) => c.point.k > 100)!.point
    assert.ok(Math.abs(vapor.k - 116.344393) < 1e-6)
    assert.ok(Math.abs(vapor.p - saturation(nitrogen, vapor.k)) < 1e-8)
    assert.deepEqual(snap(vapor.k + 2, vapor.p).point, vapor)
    assert.notDeepEqual(snap(vapor.k + 8, vapor.p).point, vapor)
    assert.deepEqual(snap(oxygen.freeze + 1, saturation(nitrogen, oxygen.freeze)).point, {
      k: oxygen.freeze,
      p: saturation(nitrogen, oxygen.freeze),
    })
    const zoom = axisWindow(275, 150, { factor: 8, center: 150 })
    assert.deepEqual(visibleIntersections(selected, zoom, y), [])
    assert.deepEqual(visibleIntersections([oxygen, co2], x, y), [])
  }
})

test("crossings include the upper limit ray and exclude extrapolated curves", () => {
  const x = axisWindow(1000, 100, fit),
    y = axisWindow(7000, 100, fit)
  const limit = substances.find((s) => s.id === "acid")!
  const water = substances.find((s) => s.id === "water")!
  const pollutant = substances.find((s) => s.id === "pollutant")!
  const hits = visibleIntersections([limit, pollutant, water], x, y)
  assert.ok(
    hits.some(
      (c) => c.point.k === limit.critical && c.point.p === saturation(pollutant, limit.critical),
    ),
  )
  assert.ok(!hits.some((c) => c.point.k === limit.critical && c.second === water))
})

test("panning leaves the probe in place, respects bounds and shifts in axis units", () => {
  const t = axisWindow(200, 75, { factor: 4, center: 75 })
  const shifted = axisWindow(200, 75, t.pan(1))
  assert.deepEqual([shifted.min, shifted.max], [100, 150])
  assert.equal(axisWindow(200, 75, t.pan(-100)).min, 0)
  assert.equal(axisWindow(200, 75, t.pan(100)).max, 200)
  assert.deepEqual(axisWindow(200, 75, fit).pan(1), fit)
  const p = axisWindow(10000, 100, { factor: 2, center: 100 }, true)
  const log = axisWindow(10000, 100, p.pan(0.5), true)
  assert.deepEqual([log.min, log.max], [100, 10000])
})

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
