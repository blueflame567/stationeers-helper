import atlas from "./atlas.json" with { type: "json" }

export const { worlds, size, build } = atlas
export type World = keyof typeof worlds
export const worldIds = Object.keys(worlds) as World[]
export type Cell = { x: number; y: number }
export type Zone = { id: number; ores: string[]; cells: number }
export type Region = {
  id: number
  name: string
  cells: number
  anchor: Cell
  radius: number
  zones: Zone[]
}

export function indexWorld(id: World) {
  const data = worlds[id]
  const areas = new Uint8Array(size * size)
  const deposits = new Int8Array(size * size)
  const regions: Region[] = data.names.map((name, i) => ({
    id: i,
    name,
    cells: 0,
    anchor: { x: 0, y: 0 },
    radius: 0,
    zones: [],
  }))
  data.rows.forEach((row, y) => {
    let start = 0
    for (let i = 0; i < row.length; i += 3) {
      const end = row[i],
        area = row[i + 1],
        deposit = row[i + 2]
      areas.fill(area, y * size + start, y * size + end)
      deposits.fill(deposit, y * size + start, y * size + end)
      const region = regions[area]
      region.cells += end - start
      let zone = region.zones.find((z) => z.id === deposit)
      if (!zone) {
        zone = { id: deposit, ores: data.ores[deposit] ?? [], cells: 0 }
        region.zones.push(zone)
      }
      zone.cells += end - start
      start = end
    }
  })
  for (const region of regions) region.zones.sort((a, b) => b.cells - a.cells)

  // A centroid can be outside a curved or disconnected region. Place labels
  // inside, at the cell farthest from the edge in horizontal/vertical steps.
  const depth = new Uint16Array(areas.length)
  const neighbor = (i: number, j: number) => (areas[i] === areas[j] ? depth[j] : 0)
  for (let i = 0; i < areas.length; i++) {
    depth[i] = 1 + Math.min(i % size === 0 ? 0 : neighbor(i, i - 1), neighbor(i, i - size))
  }
  for (let i = areas.length - 1; i >= 0; i--) {
    const x = i % size,
      y = Math.floor(i / size)
    depth[i] = Math.min(
      depth[i],
      1 + (x === size - 1 ? 0 : neighbor(i, i + 1)),
      1 + neighbor(i, i + size),
    )
    const region = regions[areas[i]]
    if (depth[i] > region.radius) {
      region.radius = depth[i]
      region.anchor = { x, y }
    }
  }
  function locate({ x, y }: Cell) {
    const index = y * size + x
    return { region: regions[areas[index]], zone: deposits[index] }
  }
  return { id, title: data.title, ores: data.ores, areas, deposits, regions, depth, locate }
}
export type Atlas = ReturnType<typeof indexWorld>

export type View = { x: number; y: number; zoom: number }
export const full: View = { x: 0, y: 0, zoom: 1 }
const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v))
export function viewAt(x: number, y: number, zoom: number): View {
  const limit = size - size / zoom
  return { x: clamp(x, limit), y: clamp(y, limit), zoom }
}

// Pointer coordinates are fractions of the visible canvas, independent of DPI.
export function cellAt(view: View, u: number, v: number): Cell {
  const span = size / view.zoom
  return {
    x: clamp(Math.floor(view.x + u * span), size - 1),
    y: clamp(Math.floor(view.y + v * span), size - 1),
  }
}

export function recenter(cell: Cell, zoom: number) {
  return viewAt(cell.x + 0.5 - size / zoom / 2, cell.y + 0.5 - size / zoom / 2, zoom)
}
