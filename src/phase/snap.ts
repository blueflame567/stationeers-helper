import { armstrong, saturation, type Substance } from "../physics/substances.ts"
import type { Axis } from "./axes"

type Point = { k: number; p: number }

// Compare distances on screen so steep curves and logarithmic pressure work like the drawing.
export function snapToBoundary(
  s: Substance,
  point: Point,
  x: Axis,
  y: Axis,
  width: number,
  height: number,
) {
  const distance = (k: number, p: number) =>
    ((x.fraction(k) - x.fraction(point.k)) * width) ** 2 +
    ((y.fraction(p) - y.fraction(point.p)) * height) ** 2
  let best = point
  let closest = Infinity
  function consider(k: number, p: number) {
    if (k < x.min || k > x.max || p < y.min || p > y.max) return
    const d = distance(k, p)
    if (d < closest) {
      closest = d
      best = { k, p }
    }
  }
  consider(Math.min(s.freeze, point.k), armstrong)
  consider(s.freeze, Math.max(armstrong, point.p))
  consider(s.critical, Math.max(s.max, point.p))

  // Clip the vapor curve before searching. Evaluate the game equation at the
  // final temperature instead of interpolating between SVG vertices.
  if (y.max < saturation(s, s.freeze) || y.min > s.max) return best
  const low = Math.max(x.min, s.freeze, y.min > s.min ? (y.min / s.a) ** (1 / s.b) : 0)
  const high = Math.min(x.max, s.critical, (y.max / s.a) ** (1 / s.b))
  if (high < low) return best
  const dist = (k: number) => distance(k, saturation(s, k))
  const step = (high - low) / 32
  let seed = low
  for (let i = 1; i <= 32; i++) {
    const k = low + i * step
    if (dist(k) < dist(seed)) seed = k
  }
  let a = Math.max(low, seed - step),
    b = Math.min(high, seed + step)
  for (let i = 0; i < 44; i++) {
    const third = (b - a) / 3
    if (dist(a + third) < dist(b - third)) b -= third
    else a += third
  }
  for (const k of [low, high, (a + b) / 2]) consider(k, saturation(s, k))
  return best
}
