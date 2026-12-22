import { test } from "node:test"
import assert from "node:assert/strict"
import { solve, composition, type Variable } from "../src/gas/calculator.ts"

test("pressure in kPa and round trip for every variable", () => {
  const state = solve("pressure", { pressure: 0, volume: 10, moles: 1, temperature: 300 })
  assert.ok(Math.abs(state.pressure - 249.432) < 1e-9)
  for (const v of Object.keys(state) as Variable[]) {
    assert.ok(Math.abs(solve(v, { ...state, [v]: 0 })[v] - state[v]) < 1e-9)
  }
  assert.throws(() => solve("moles", { ...state, temperature: 0 }))
})
test("mixture conserves moles and pressure", () => {
  const state = { pressure: 300, volume: 64, moles: 10, temperature: 250 }
  const [a, b] = composition(
    [
      { id: "methane", parts: 2 },
      { id: "oxygen", parts: 1 },
    ],
    state,
  )
  assert.equal(a.partial, 200)
  assert.equal(b.partial, 100)
  assert.ok(Math.abs(a.moles + b.moles - 10) < 1e-9)
  assert.deepEqual(composition([{ id: "oxygen", parts: 0 }], state), [])
})
