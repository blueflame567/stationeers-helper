import { armstrong, saturation, type Substance } from "../physics/substances.ts"
import type { Axis } from "./axes"

type Point = { k: number; p: number }
export type Intersection = { point: Point; first: Substance; second: Substance }

// The shared horizontal 6.3 kPa floor has no isolated crossing.
// Each vapor curve consists of a power law with a lower pressure clamp.
export function visibleIntersections(selected: Substance[], x: Axis, y: Axis) {
  const result: Intersection[] = []
  for (const [index, first] of selected.entries()) {
    for (const second of selected.slice(index + 1)) {
      const add = (k: number, p: number) => {
        if (k >= x.min && k <= x.max && p >= y.min && p <= y.max)
          result.push({ point: { k, p }, first, second })
      }
      const low = Math.max(first.freeze, second.freeze)
      const high = Math.min(first.critical, second.critical)
      if (low > high) continue
      // Solve a₁ k^b₁ = a₂ k^b₂ only inside both plotted domains.
      if (first.b !== second.b) {
        const k = Math.exp((Math.log(second.a) - Math.log(first.a)) / (first.b - second.b))
        if (
          k >= low &&
          k <= high &&
          k >= (first.min / first.a) ** (1 / first.b) &&
          k >= (second.min / second.a) ** (1 / second.b)
        )
          add(k, saturation(first, k))
      }
      for (const [line, curve] of [
        [first, second],
        [second, first],
      ]) {
        // A fixed freeze temperature can leave a flat section at min pressure.
        const end = (line.min / line.a) ** (1 / line.b)
        if (end > line.freeze && line.min > curve.min) {
          const k = (line.min / curve.a) ** (1 / curve.b)
          if (k >= low && k <= Math.min(high, end)) add(k, line.min)
        }
        // Vertical freezing and maximum-temperature rays only extend upward.
        for (const [k, base] of [
          [line.freeze, armstrong],
          [line.critical, line.max],
        ]) {
          if (k < curve.freeze || k > curve.critical) continue
          const p = saturation(curve, k)
          if (p >= base) add(k, p)
        }
      }
    }
  }
  return result
}

// Compare distances on screen so steep curves and logarithmic pressure work like the drawing.
export function snapToBoundary(
  selected: Substance[],
  point: Point,
  x: Axis,
  y: Axis,
  width: number,
  height: number,
  crossings = visibleIntersections(selected, x, y),
) {
  const px = x.fraction(point.k)
  const py = y.fraction(point.p)
  const distance = (k: number, p: number) =>
    ((x.fraction(k) - px) * width) ** 2 + ((y.fraction(p) - py) * height) ** 2
  // A small screen-space target makes an exact crossing selectable at any zoom.
  let hit: Intersection | undefined
  let radiusSquared = 10 ** 2
  for (const crossing of crossings) {
    const d = distance(crossing.point.k, crossing.point.p)
    if (d <= radiusSquared) {
      hit = crossing
      radiusSquared = d
    }
  }
  if (hit) return { point: hit.point, substance: hit.first }

  let best = { point, substance: selected[0] }
  let closest = Infinity
  for (const s of selected) {
    function consider(k: number, p: number) {
      if (k < x.min || k > x.max || p < y.min || p > y.max) return
      const d = distance(k, p)
      if (d < closest) {
        closest = d
        best = { point: { k, p }, substance: s }
      }
    }
    consider(Math.min(s.freeze, point.k), armstrong)
    consider(s.freeze, Math.max(armstrong, point.p))
    consider(s.critical, Math.max(s.max, point.p))

    // Clip the vapor curve before searching. Evaluate the game equation at the
    // final temperature instead of interpolating between SVG vertices.
    if (y.max < saturation(s, s.freeze) || y.min > s.max) continue
    const low = Math.max(x.min, s.freeze, y.min > s.min ? (y.min / s.a) ** (1 / s.b) : 0)
    const high = Math.min(x.max, s.critical, (y.max / s.a) ** (1 / s.b))
    if (high < low) continue
    const dist = (k: number) => distance(k, saturation(s, k))
    const step = (high - low) / 32
    let seed = low
    let seedDistance = dist(seed)
    for (let i = 1; i <= 32; i++) {
      const k = low + i * step
      const d = dist(k)
      if (d < seedDistance) {
        seed = k
        seedDistance = d
      }
    }
    let a = Math.max(low, seed - step),
      b = Math.min(high, seed + step)
    for (let i = 0; i < 44; i++) {
      const third = (b - a) / 3
      if (dist(a + third) < dist(b - third)) b -= third
      else a += third
    }
    for (const k of [low, high, (a + b) / 2]) consider(k, saturation(s, k))
  }
  return best
}
