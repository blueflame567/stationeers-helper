import { test } from "node:test"
import assert from "node:assert/strict"
import { substances, phaseAt, saturation, boiling, chartExtent } from "../src/physics/substances.ts"
import { displayTemp, kelvin, displayPressure, pressureKPa } from "../src/physics/units.ts"

test("Stationpedia reference points and fixed thresholds", () => {
  const [oxygen, nitrogen, co2, , water] = substances
  assert.equal(oxygen.freeze.toFixed(2), "56.42")
  assert.equal(nitrogen.critical.toFixed(1), "190.0")
  assert.equal(co2.freeze.toFixed(2), "217.82")
  assert.equal(water.freeze.toFixed(2), "273.15")
  assert.equal(boiling(water, 101.325)?.toFixed(2), "384.01")
  assert.equal(boiling(co2, 101.325), null)
  assert.equal(phaseAt(co2, 200, 6.2999), "Gas")
  assert.equal(phaseAt(co2, 200, 6.3), "Solid")
  assert.equal(phaseAt(water, 293.15, 101.325), "Liquid")
  assert.equal(phaseAt(oxygen, 293.15, 101.325), "Gas")
})

test("all curves invert and clamp at the maximum liquid temperature", () => {
  for (const s of substances) {
    assert.ok(chartExtent(s) > s.critical && s.critical > s.freeze)
    const k = (s.freeze + s.critical) / 2
    const p = saturation(s, k)
    assert.ok(Math.abs(boiling(s, p)! - k) < 1e-8)
    assert.equal(phaseAt(s, k, p * 1.01), "Liquid")
    assert.equal(phaseAt(s, k, p * 0.99), "Gas")
    assert.equal(phaseAt(s, s.critical + 0.01, 60000), "Gas")
    assert.equal(phaseAt(s, s.freeze, 60000), "Solid")
  }
})
test("unit conversions do not change the probe", () => {
  assert.equal(kelvin(displayTemp(150, "°C"), "°C"), 150)
  assert.equal(pressureKPa(displayPressure(6000, "MPa"), "MPa"), 6000)
})
