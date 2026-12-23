import { test } from "node:test"
import assert from "node:assert/strict"
import { build, cellAt, full, indexWorld, recenter, size, worldIds, worlds } from "../src/map/atlas.ts"
import { gameBuild } from "../src/physics/substances.ts"

test("atlas covers all six world grids and places labels inside their regions", () => {
  assert.equal(build, gameBuild)
  assert.equal(size, 512)
  assert.deepEqual(worldIds, ["mars", "moon", "europa", "mimas", "venus", "vulcan"])
  const counts = { mars: 61, moon: 33, europa: 40, mimas: 42, venus: 129, vulcan: 91 }
  for (const id of worldIds) {
    const map = indexWorld(id)
    assert.equal(map.regions.length, counts[id])
    assert.equal(map.ores.length, 11)
    assert.equal(worlds[id].rows.length, size)
    for (const row of worlds[id].rows) {
      assert.equal(row.length % 3, 0)
      let last = 0
      for (let i = 0; i < row.length; i += 3) {
        assert.ok(
          row[i] > last &&
            map.regions[row[i + 1]] &&
            (row[i + 2] === -1 || map.ores[row[i + 2]]?.length),
        )
        last = row[i]
      }
      assert.equal(last, size)
    }
    for (const region of map.regions) {
      assert.equal(map.locate(region.anchor).region, region)
      assert.equal(
        region.zones.reduce((n, z) => n + z.cells, 0),
        region.cells,
      )
    }
    assert.equal(
      map.regions.reduce((n, r) => n + r.cells, 0),
      size ** 2,
    )
    assert.equal(map.deposits.filter((id) => id === -1).length, id === "moon" ? 1 : 0)
  }
  assert.equal(indexWorld("moon").locate({ x: 132, y: 469 }).zone, -1)
})

test("a local deposit is distinct from all profiles intersecting Callisto Flats", () => {
  const mars = indexWorld("mars")
  const { region, zone } = mars.locate({ x: 383, y: 74 })
  assert.equal(region.name, "Callisto Flats")
  assert.deepEqual(mars.ores[zone], ["Nickel"])
  assert.deepEqual(
    region.zones.map((z) => [z.ores, z.cells]),
    [
      [["Nickel"], 3041],
      [["Silver"], 2131],
      [["Iron", "Copper", "Silicon"], 2124],
    ],
  )
  assert.deepEqual(mars.ores[mars.locate({ x: 427, y: 27 }).zone], ["Iron", "Copper", "Silicon"])
  assert.deepEqual(mars.ores[mars.locate({ x: 459, y: 57 }).zone], ["Silver"])
})

test("map hit testing keeps zoomed selections centered and clamps at the edges", () => {
  const cell = { x: 383, y: 74 }
  assert.deepEqual(cellAt(recenter(cell, 4), 0.5, 0.5), cell)
  assert.deepEqual(cellAt(full, 1, 1), { x: 511, y: 511 })
  assert.deepEqual(cellAt(recenter({ x: 0, y: 0 }, 8), 0, 0), { x: 0, y: 0 })
  assert.deepEqual(cellAt(recenter({ x: 511, y: 511 }, 8), 1, 1), { x: 511, y: 511 })
})
