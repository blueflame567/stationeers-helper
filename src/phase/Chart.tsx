import { useLayoutEffect, useRef, useState, type PointerEvent } from "react"
import { Crosshair, Droplets, Snowflake, Wind } from "lucide-react"
import { armstrong, saturation, type Substance } from "../physics/substances"
import { linearTicks, pressureTicks, type Axis, type Zoom } from "./axes"
import { snapToBoundary, visibleIntersections } from "./snap"
import {
  displayPressure,
  displayTemp,
  fmt,
  round,
  type PressureUnit,
  type TempUnit,
} from "../physics/units"

export const phases = { Solid: Snowflake, Liquid: Droplets, Gas: Wind }
export type Point = { k: number; p: number }
export type Scale = "Log" | "Linear"

type Props = {
  s: Substance
  selected: Substance[]
  point: Point
  onChange: (next: Point, active?: Substance) => void
  panMode: boolean
  snap: boolean
  onPan: (x: Zoom, y: Zoom) => void
  onCenter: () => void
  tempAxis: Axis
  pressureAxis: Axis
  scale: Scale
  tUnit: TempUnit
  pUnit: PressureUnit
}
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

export default function Chart({
  s,
  selected,
  point,
  onChange,
  panMode,
  snap,
  onPan,
  onCenter,
  tempAxis,
  pressureAxis,
  scale,
  tUnit,
  pUnit,
}: Props) {
  const comparing = selected.length > 1
  const holder = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 800, h: 400 })
  const [hover, setHover] = useState<Point | null>(null)
  const drag = useRef<{ id: number; x: number; y: number; horizontal: Axis; vertical: Axis } | null>(
    null,
  )
  function endDrag(e: PointerEvent<SVGSVGElement>) {
    if (drag.current?.id === e.pointerId) drag.current = null
  }
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height }),
    )
    observer.observe(holder.current!)
    return () => observer.disconnect()
  }, [])
  const { w, h } = size
  const small = w < 560
  const left = small ? 58 : 83,
    top = 14,
    right = w - (small ? 16 : 26),
    bottom = h - 58
  const width = right - left,
    height = bottom - top
  const log = scale === "Log"
  const { min: minK, max: maxK } = tempAxis
  const { min: minP, max: maxP } = pressureAxis
  const zoomed = tempAxis.zoom !== 1 || pressureAxis.zoom !== 1
  const x = (k: number) => left + tempAxis.fraction(k) * width
  const y = (p: number) => bottom - height * pressureAxis.fraction(p)
  const freezeX = x(s.freeze),
    critX = x(s.critical),
    minY = y(armstrong),
    baseY = y(saturation(s, s.freeze))
  const curveFor = (a: Substance) =>
    Array.from({ length: 181 }, (_, i) => {
      const k = a.freeze + ((a.critical - a.freeze) * i) / 180
      return [x(k), y(saturation(a, k))].join(",")
    }).join(" ")
  const curve = curveFor(s)
  const offset = tUnit === "K" ? 0 : 273.15
  const xTicks = linearTicks(minK - offset, maxK - offset, small ? 4 : 9).map((v) => v + offset)
  const yTicks = pressureTicks(pressureAxis, log)
  const px = x(point.k),
    py = y(point.p)
  const visible = px >= left - 0.001 && px <= right + 0.001 && py >= top - 0.001 && py <= bottom + 0.001
  const crossings = snap && comparing ? visibleIntersections(selected, tempAxis, pressureAxis) : []
  const intersection = crossings.find(
    (c) => c.first === s && c.point.k === point.k && c.point.p === point.p,
  )
  function pointer(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const frac = clamp((bottom - (e.clientY - rect.top)) / height, 0, 1)
    const next = {
      k: clamp(
        round(tempAxis.value(clamp((e.clientX - rect.left - left) / width, 0, 1)), 3),
        minK,
        maxK,
      ),
      p: clamp(round(pressureAxis.value(frac), 5), minP, maxP),
    }
    return snap
      ? snapToBoundary(selected, next, tempAxis, pressureAxis, width, height, crossings)
      : { point: next, substance: s }
  }
  const label = (name: keyof typeof phases, cx: number, cy: number) => {
    const Icon = phases[name]
    return (
      <g className={"phase-name " + name} transform={"translate(" + cx + " " + cy + ")"}>
        <Icon size={small ? 17 : 22} x={small ? -8 : -11} y={-22} />
        <text y="17" textAnchor="middle">
          {name}
        </text>
      </g>
    )
  }
  const liquidX = (freezeX + critX) / 2
  const liquidY = top + (y(saturation(s, (s.freeze + s.critical) / 2)) - top) * 0.45
  const gasX = left + width * 0.81
  const gasY = top + height * 0.69
  const temperature = fmt(displayTemp(point.k, tUnit), 2) + " " + tUnit
  const pressure = fmt(displayPressure(point.p, pUnit), pUnit === "MPa" ? 5 : 2) + " " + pUnit
  const probeText = temperature + " · " + pressure
  const lineWidth = (line: string) => line.length * 7.25 + 21
  const names = intersection ? s.name + " × " + intersection.second.name : s.name
  const probeName =
    intersection && lineWidth(names) > width - 6 ? s.symbol + " × " + intersection.second.symbol : names
  const readings = snap && lineWidth(probeText) > width - 6 ? [temperature, pressure] : [probeText]
  const textWidth = Math.max(...readings.map(lineWidth), snap ? lineWidth(probeName) : 0)
  const tipHeight = 32 + (snap ? 18 : 0) + (readings.length - 1) * 16
  const tipX = clamp(
    px + 14 + textWidth < right ? px + 14 : px - 14 - textWidth,
    left + 3,
    right - textWidth - 3,
  )
  const tipY = py - tipHeight - 14 < top ? py + 14 : py - tipHeight - 14
  return (
    <div className={panMode ? "plot pan-mode" : "plot"} ref={holder}>
      <svg
        width="100%"
        height="100%"
        role="group"
        aria-label={
          s.name + " pressure and temperature phase diagram. Use arrow keys to move the probe."
        }
        tabIndex={0}
        onKeyDown={(e) => {
          if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return
          e.preventDefault()
          const factor = e.shiftKey ? 10 : 1
          const dx = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0
          const dy = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0
          onChange({
            k: clamp(point.k + (factor * dx) / tempAxis.zoom, minK, maxK),
            p: clamp(
              log ? point.p * 10 ** ((dy * factor * 0.02) / pressureAxis.zoom) : point.p + dy * factor,
              minP,
              maxP,
            ),
          })
        }}
        onAuxClick={(e) => {
          if (e.button === 1) e.preventDefault()
        }}
        onPointerDown={(e) => {
          if (!e.isPrimary || (e.button !== 0 && e.button !== 1)) return
          if (e.button === 1) e.preventDefault()
          e.currentTarget.setPointerCapture(e.pointerId)
          setHover(null)
          if (e.button === 1 || panMode) {
            drag.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              horizontal: tempAxis,
              vertical: pressureAxis,
            }
            return
          }
          const next = pointer(e)
          onChange(next.point, next.substance)
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onPointerMove={(e) => {
          if (!e.isPrimary) return
          const start = drag.current
          if (start?.id === e.pointerId) {
            if (zoomed)
              onPan(
                start.horizontal.pan((start.x - e.clientX) / width),
                start.vertical.pan((e.clientY - start.y) / height),
              )
            return
          }
          if (panMode) return
          const next = pointer(e)
          if (e.currentTarget.hasPointerCapture(e.pointerId)) onChange(next.point, next.substance)
          else if (e.pointerType === "mouse") setHover(next.point)
        }}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          {["Solid", "Liquid", "Gas"].map((name) => (
            <linearGradient key={name} id={name} className={name} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity={name === "Gas" ? 0.075 : 0.24} />
              <stop offset="100%" stopColor="currentColor" stopOpacity={name === "Gas" ? 0.15 : 0.1} />
            </linearGradient>
          ))}
          <clipPath id="bounds">
            <rect x={left} y={top} width={width} height={height} />
          </clipPath>
        </defs>
        <g clipPath="url(#bounds)">
          <rect x={left} y={top} width={width} height={height} fill="#101419" />
          <g opacity={comparing ? 0 : 1}>
            <path
              fill="url(#Gas)"
              d={[
                "M",
                left,
                bottom,
                "L",
                left,
                minY,
                freezeX,
                minY,
                freezeX,
                baseY,
                curve,
                critX,
                top,
                right,
                top,
                right,
                bottom,
                "Z",
              ].join(" ")}
            />
            <rect
              x={left}
              y={top}
              width={Math.max(0, freezeX - left)}
              height={Math.max(0, minY - top)}
              fill="url(#Solid)"
            />
            <path fill="url(#Liquid)" d={["M", freezeX, top, "L", curve, critX, top, "Z"].join(" ")} />
          </g>
          {xTicks.map((k) => (
            <path className="grid-line" key={k} d={["M", x(k), top, "V", bottom].join(" ")} />
          ))}
          {yTicks.map((p) => (
            <path className="grid-line" key={p} d={["M", left, y(p), "H", right].join(" ")} />
          ))}
          {comparing ? (
            selected.map((a) => (
              <g key={a.id} stroke={a.color} fill="none" strokeWidth={a === s ? 2.7 : 2}>
                <path
                  strokeDasharray="5 4"
                  strokeWidth="1.4"
                  d={["M", left, minY, "H", x(a.freeze), "V", top].join(" ")}
                />
                <polyline points={curveFor(a) + " " + x(a.critical) + "," + top} />
                <circle r={3} fill="#12161a" cx={x(a.freeze)} cy={y(saturation(a, a.freeze))} />
              </g>
            ))
          ) : (
            <>
              <path
                fill="none"
                stroke="var(--purple)"
                strokeWidth="2.2"
                d={["M", left, minY, "H", freezeX, "V", top].join(" ")}
              />
              <polyline
                points={curve + " " + critX + "," + top}
                fill="none"
                stroke="var(--blue)"
                strokeWidth="2.5"
              />
              {[
                [freezeX, baseY],
                [critX, y(s.max)],
              ].map(([cx, cy]) => (
                <circle
                  key={cx}
                  cx={cx}
                  cy={cy}
                  r={4}
                  fill="#17202e"
                  stroke="var(--blue)"
                  strokeWidth="2"
                />
              ))}
              {!zoomed &&
                freezeX - left > (small ? 37 : 55) &&
                label("Solid", (left + freezeX) / 2, top + height * 0.39)}
              {!zoomed &&
                critX - freezeX > (small ? 40 : 57) &&
                liquidY > top + 21 &&
                label("Liquid", liquidX, liquidY)}
              {!zoomed && label("Gas", gasX, gasY)}
            </>
          )}
          {crossings.map(({ point, first, second }) => (
            <path
              className="intersection"
              key={[first.id, second.id, point.k, point.p].join(":")}
              transform={"translate(" + x(point.k) + " " + y(point.p) + ")"}
              d="M0 -4.5 4.5 0 0 4.5 -4.5 0Z"
              fill="#101419"
              stroke="var(--mint)"
              strokeWidth="1.5"
            >
              <title>
                {first.name} × {second.name}
              </title>
            </path>
          ))}
          {hover && (
            <path
              pointerEvents="none"
              stroke="#ffffff42"
              fill="none"
              strokeDasharray="3 5"
              d={["M", x(hover.k), top, "V", bottom, "M", left, y(hover.p), "H", right].join(" ")}
            />
          )}
          {visible && (
            <path
              pointerEvents="none"
              stroke="#f0f6f5b8"
              strokeWidth="1.2"
              fill="none"
              strokeDasharray="5 5"
              d={["M", px, top, "V", bottom, "M", left, py, "H", right].join(" ")}
            />
          )}
        </g>
        <rect x={left} y={top} width={width} height={height} fill="none" stroke="#ffffff20" />
        <g className="ticks">
          {xTicks.map((k) => (
            <text x={x(k)} y={bottom + 21} key={k} textAnchor="middle">
              {fmt(round(displayTemp(k, tUnit), 3), 3)}
            </text>
          ))}
          {yTicks.map((p) => (
            <text x={left - 9} y={y(p) + 4} key={p} textAnchor="end">
              {fmt(displayPressure(p, pUnit), pUnit === "kPa" ? 3 : 6)}
            </text>
          ))}
        </g>
        <g className="axis-label" textAnchor="middle">
          <text x={(left + right) / 2} y={h - 8}>
            Temperature ({tUnit})
          </text>
          <text
            transform={"translate(" + (small ? 10 : 17) + " " + (top + height / 2) + ") rotate(-90)"}
          >
            Pressure ({pUnit})
          </text>
        </g>
        {visible && (
          <g pointerEvents="none">
            <circle cx={px} cy={py} r="12" fill="#ffffff19" stroke="#ffffff33" />
            <circle cx={px} cy={py} r="5.5" fill="var(--mint)" stroke="#fff" strokeWidth="2.5" />
            {(!small || snap) && textWidth <= width - 6 && (
              <g transform={"translate(" + tipX + " " + tipY + ")"} textAnchor="middle">
                <rect rx="6" width={textWidth} height={tipHeight} stroke="#647077" fill="#14181ef5" />
                {snap && (
                  <text
                    x={textWidth / 2}
                    y="19"
                    className="probe-name"
                    fill={intersection ? "var(--mint)" : s.color}
                    fontWeight="600"
                    fontSize="13"
                  >
                    {probeName}
                  </text>
                )}
                {readings.map((line, i) => (
                  <text key={i} x={textWidth / 2} y={(snap ? 38.5 : 20.5) + i * 16} className="tip">
                    {line}
                  </text>
                ))}
              </g>
            )}
          </g>
        )}
      </svg>
      {!visible && (
        <button className="outlined center-probe" onClick={onCenter}>
          <Crosshair size={16} />
          Center probe
        </button>
      )}
    </div>
  )
}
