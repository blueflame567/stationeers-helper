import { size, type Atlas, type View, type World, type Cell } from "./atlas"

export const planetColors: Record<World, string> = {
  mars: "#e2885d",
  moon: "#b4bfd2",
  europa: "#76ceec",
  mimas: "#b8a2e6",
  venus: "#efb963",
  vulcan: "#ec6050",
}
const hues: Record<World, number> = {
  mars: 19,
  moon: 217,
  europa: 194,
  mimas: 252,
  venus: 39,
  vulcan: 2,
}
const colors = [
  "#8894ac",
  "#679af2",
  "#e9b448",
  "#e79876",
  "#e07359",
  "#63bba4",
  "#ae86e2",
  "#86bf70",
  "#d282ae",
  "#a8c9db",
  "#68b8d5",
]
export const zoneColor = (id: number) => colors[id] ?? "#505763"

// Only geography contributes to the base layer. Deposit colors and edges
// are constructed separately when the player chooses to reveal them.
export function cartography(map: Atlas, reveal: boolean) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  const borders = new Path2D()
  const outlines = map.regions.map(() => new Path2D())
  const seams = new Path2D()
  function edge(i: number, j: number, x: number, y: number, dx: number, dy: number) {
    const a = map.areas[i],
      b = map.areas[j]
    if (a === b && (!reveal || map.deposits[i] === map.deposits[j])) return
    for (const line of a === b ? [seams] : [borders, outlines[a], outlines[b]]) {
      line.moveTo(x, y)
      line.lineTo(x + dx, y + dy)
    }
  }
  const fills = map.regions.map(() => new Path2D())
  const image = ctx.createImageData(size, size)
  const swatches = map.regions.map(({ id }) => {
    const hue = hues[map.id] + ((id * 17) % 25) - 12
    const sat = map.id === "moon" ? 14 : 35 + ((id * 13) % 16)
    ctx.fillStyle = "hsl(" + hue + " " + sat + "% " + (24 + ((id * 7) % 14) + (id % 5)) + "%)"
    ctx.fillRect(0, 0, 1, 1)
    return ctx.getImageData(0, 0, 1, 1).data
  })
  const oreColors = map.ores.map((_, id) => {
    ctx.fillStyle = zoneColor(id)
    ctx.fillRect(0, 0, 1, 1)
    return ctx.getImageData(0, 0, 1, 1).data
  })
  for (let y = 0; y < size; y++) {
    let start = 0
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      const region = map.areas[i],
        zone = map.deposits[i]
      if (x === size - 1 || region !== map.areas[i + 1]) {
        fills[region].rect(start, y, x - start + 1, 1)
        start = x + 1
      }
      const color = reveal ? oreColors[zone] : swatches[region]
      const shade = (reveal ? 0.59 : 1) * (1 - 0.25 * Math.exp(-map.depth[i] / 6))
      for (let c = 0; c < 3; c++) image.data[4 * i + c] = (color?.[c] ?? 62) * shade
      image.data[4 * i + 3] = 255
      if (x > 0) edge(i, i - 1, x, y, 0, 1)
      if (y > 0) edge(i, i - size, x, y, 1, 0)
    }
  }
  ctx.putImageData(image, 0, 0)
  return {
    canvas,
    borders,
    outlines,
    seams,
    fills,
    labels: [...map.regions].sort((a, b) => b.radius - a.radius),
  }
}

export function drawMap(
  canvas: HTMLCanvasElement,
  layer: ReturnType<typeof cartography>,
  view: View,
  showNames: boolean,
  pinned: number,
  pin: Cell,
  hovered?: number,
) {
  const width = canvas.clientWidth
  if (!width) return
  const pixels = Math.round(width * Math.min(window.devicePixelRatio || 1, 2))
  if (canvas.width !== pixels) canvas.width = canvas.height = pixels
  const ctx = canvas.getContext("2d")!
  const scale = (width * view.zoom) / size
  const unit = pixels / width
  ctx.setTransform(unit, 0, 0, unit, 0, 0)
  ctx.save()
  ctx.scale(scale, scale)
  ctx.translate(-view.x, -view.y)
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(layer.canvas, 0, 0)
  ctx.fillStyle = "#65ffd635"
  ctx.fill(layer.fills[pinned])
  if (hovered !== undefined && hovered !== pinned) {
    ctx.fillStyle = "#ffffff22"
    ctx.fill(layer.fills[hovered])
  }
  ctx.lineCap = "round"
  ctx.lineWidth = 1 / scale
  ctx.strokeStyle = "#d6f3ff99"
  ctx.stroke(layer.borders)
  ctx.strokeStyle = "#19222bc9"
  ctx.stroke(layer.seams)
  ctx.strokeStyle = "#75ffce"
  ctx.lineWidth = 2 / scale
  ctx.stroke(layer.outlines[pinned])
  ctx.lineWidth = 0.75 / scale
  ctx.strokeStyle = "#ffffff24"
  ctx.beginPath()
  for (let i = 64; i < size; i += 64) {
    ctx.moveTo(i, 0)
    ctx.lineTo(i, size)
    ctx.moveTo(0, i)
    ctx.lineTo(size, i)
  }
  ctx.stroke()
  ctx.restore()

  if (!showNames) return
  const font = width < 430 ? 10 : 12
  ctx.font = "580 " + font + "px 'Inter Variable', sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.lineJoin = "round"
  ctx.lineWidth = 3
  ctx.strokeStyle = "#111720ce"
  ctx.fillStyle = "#f8fafc"
  const markerX = (pin.x + 0.5 - view.x) * scale
  const markerY = (pin.y + 0.5 - view.y) * scale
  const occupied = [{ x: markerX, y: markerY, w: 12, h: 12 }]
  for (const { name, anchor, radius } of layer.labels) {
    if (radius * scale < font * 0.85) continue
    const x = (anchor.x + 0.5 - view.x) * scale
    let y = (anchor.y + 0.5 - view.y) * scale
    const lines = [name]
    if (ctx.measureText(name).width > radius * scale * 1.7 && name.includes(" ")) {
      const split = name.lastIndexOf(" ")
      lines.splice(0, 1, name.slice(0, split), name.slice(split + 1))
    }
    const w = Math.max(...lines.map((line) => ctx.measureText(line).width)) / 2 + 4
    const h = (lines.length * (font + 2)) / 2 + 2
    if (Math.abs(x - markerX) < w + 12 && Math.abs(y - markerY) < h + 12)
      y = markerY + (markerY > width / 2 ? -1 : 1) * (h + 13)
    if (x < w || x > width - w || y < h || y > width - h) continue
    if (occupied.some((box) => Math.abs(x - box.x) < box.w + w && Math.abs(y - box.y) < box.h + h))
      continue
    occupied.push({ x, y, w, h })
    lines.forEach((line, i) => {
      const row = y + (i - (lines.length - 1) / 2) * (font + 2)
      ctx.strokeText(line, x, row)
      ctx.fillText(line, x, row)
    })
  }
}
