export type Zoom = { factor: number; center: number; panned?: boolean }
export const fit: Zoom = { factor: 1, center: 0 }

// Calculate one axis at a time, in the same linear or log space used by the plot.
export function axisWindow(max: number, point: number, zoom: Zoom, log = false) {
  const forward = (v: number) => (log ? Math.log10(Math.max(1, v)) : v)
  const reverse = (v: number) => (log ? 10 ** v : v)
  const span = forward(max) / zoom.factor
  const limit = forward(max) - span
  const bound = (offset: number) => Math.min(limit, Math.max(0, offset))
  const centered = (v: number) => bound(forward(v) - span / 2)
  let low = centered(zoom.center)
  if (!zoom.panned && (forward(point) < low - 1e-8 || forward(point) > low + span + 1e-8))
    low = centered(point)
  const minValue = low === 0 ? (log ? 1 : 0) : reverse(low)
  const maxValue = low === limit ? max : reverse(low + span)
  return {
    min: minValue,
    max: maxValue,
    zoom: zoom.factor,
    // Shift by a fraction of the visible span, including on logarithmic axes.
    pan: (delta: number): Zoom =>
      zoom.factor === 1
        ? fit
        : {
            factor: zoom.factor,
            center: reverse(bound(low + delta * span) + span / 2),
            panned: true,
          },
    fraction: (n: number) => (forward(n) - low) / span,
    value: (fraction: number) => reverse(low + fraction * span),
  }
}
export type Axis = ReturnType<typeof axisWindow>

export function linearTicks(min: number, max: number, count: number) {
  const raw = (max - min) / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = power * ([1, 1.5, 2, 2.5, 3, 4, 5, 7.5, 10].find((n) => n >= raw / power) ?? 10)
  const first = Math.ceil(min / step - 1e-9) * step
  return Array.from({ length: Math.max(0, 1 + Math.floor((max - first) / step + 1e-9)) }, (_, i) =>
    Number((first + i * step).toPrecision(12)),
  )
}
export function pressureTicks(axis: Axis, log: boolean) {
  if (!log) return linearTicks(axis.min, axis.max, 6)
  const { min, max } = axis
  const orders = Math.log10(max / min)
  if (orders < 0.7) return linearTicks(min, max, 5)
  const multipliers = orders > 3 ? [1] : orders > 1 ? [1, 2, 5] : [1, 1.5, 2, 3, 5, 7.5]
  const ticks: number[] = []
  for (let n = Math.floor(Math.log10(min)); n <= Math.ceil(Math.log10(max)); n++) {
    for (const m of multipliers) {
      const v = m * 10 ** n
      if (v >= min && v <= max) ticks.push(v)
    }
  }
  if (axis.fraction(ticks.at(-1) ?? min) < 0.9) ticks.push(max)
  return ticks
}
