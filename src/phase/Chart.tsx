import { useLayoutEffect, useRef, useState, type PointerEvent } from "react"
import { Droplets, Snowflake, Wind } from "lucide-react"
import { armstrong, saturation, type Substance } from "../physics/substances"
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
  onChange: (next: Point) => void
  maxK: number
  maxP: number
  scale: Scale
  tUnit: TempUnit
  pUnit: PressureUnit
}
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

export default function Chart({ s, selected, point, onChange, maxK, maxP, scale, tUnit, pUnit }: Props) {
  const comparing = selected.length > 1
  const holder = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 800, h: 400 })
  const [hover, setHover] = useState<Point | null>(null)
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
  const minP = log ? 1 : 0
  const x = (k: number) => left + (k / maxK) * width
  const y = (p: number) => bottom - height * (log ? Math.log(Math.max(1, p)) / Math.log(maxP) : p / maxP)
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
  const nx = small ? 4 : 9
  const xStep =
    [
      1, 2, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1500,
      2000, 2500, 5000, 10000,
    ].find((n) => n >= maxK / nx) ?? maxK / 4
  const firstK = tUnit === "K" ? 0 : 273.15 + Math.ceil(-273.15 / xStep) * xStep
  const xTicks = Array.from(
    { length: Math.max(0, 1 + Math.floor((maxK - firstK) / xStep)) },
    (_, i) => i * xStep + firstK,
  )
  const yTicks = log
    ? [
        1,
        10,
        100,
        1000,
        10000,
        60000,
        ...[1e5, 1e6, 1e7, 1e8, 1e9].filter(
          (v) => v > 60000 && v <= maxP && Math.abs(y(v) - y(60000)) > 24,
        ),
      ]
    : Array.from({ length: 7 }, (_, i) => (maxP * i) / 6)
  const px = x(point.k),
    py = y(point.p)
  function pointer(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const frac = clamp((bottom - (e.clientY - rect.top)) / height, 0, 1)
    return {
      k: round(clamp((e.clientX - rect.left - left) / width, 0, 1) * maxK, 2),
      p: round(log ? maxP ** frac : maxP * frac, 3),
    }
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
  const probeText =
    fmt(displayTemp(point.k, tUnit), 2) +
    " " +
    tUnit +
    "  ·  " +
    fmt(displayPressure(point.p, pUnit), pUnit === "MPa" ? 5 : 2) +
    " " +
    pUnit
  const textWidth = probeText.length * 7.25 + 21
  const tipX = clamp(
    px + 14 + textWidth < right ? px + 14 : px - 14 - textWidth,
    left + 3,
    right - textWidth - 3,
  )
  const tipY = py - 46 < top ? py + 14 : py - 46
  return (
    <div className="plot" ref={holder}>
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
            k: clamp(point.k + factor * dx, 0, maxK),
            p: clamp(log ? point.p * 10 ** (dy * factor * 0.02) : point.p + dy * factor, minP, maxP),
          })
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          setHover(null)
          onChange(pointer(e))
        }}
        onPointerMove={(e) => {
          const next = pointer(e)
          if (e.currentTarget.hasPointerCapture(e.pointerId)) onChange(next)
          else if (e.pointerType === "mouse") setHover(next)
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
            <rect x={left} y={top} width={freezeX - left} height={minY - top} fill="url(#Solid)" />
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
              {freezeX - left > (small ? 37 : 55) &&
                label("Solid", (left + freezeX) / 2, top + height * 0.39)}
              {critX - freezeX > (small ? 40 : 57) &&
                liquidY > top + 21 &&
                label("Liquid", liquidX, liquidY)}
              {label("Gas", gasX, gasY)}
            </>
          )}
          {hover && (
            <path
              stroke="#ffffff42"
              fill="none"
              strokeDasharray="3 5"
              d={["M", x(hover.k), top, "V", bottom, "M", left, y(hover.p), "H", right].join(" ")}
            />
          )}
          <path
            stroke="#f0f6f5b8"
            strokeWidth="1.2"
            fill="none"
            strokeDasharray="5 5"
            d={["M", px, top, "V", bottom, "M", left, py, "H", right].join(" ")}
          />
        </g>
        <rect x={left} y={top} width={width} height={height} fill="none" stroke="#ffffff20" />
        <g className="ticks">
          {xTicks.map((k) => (
            <text x={x(k)} y={bottom + 21} key={k} textAnchor="middle">
              {fmt(displayTemp(k, tUnit), 1)}
            </text>
          ))}
          {yTicks.map((p) => (
            <text x={left - 9} y={y(p) + 4} key={p} textAnchor="end">
              {fmt(displayPressure(p, pUnit), pUnit === "kPa" ? 0 : 3)}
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
        <circle cx={px} cy={py} r="12" fill="#ffffff19" stroke="#ffffff33" />
        <circle cx={px} cy={py} r="5.5" fill="var(--mint)" stroke="#fff" strokeWidth="2.5" />
        {!small && textWidth < width && (
          <g transform={"translate(" + tipX + " " + tipY + ")"}>
            <rect rx="6" width={textWidth} height="32" stroke="#647077" fill="#14181ef5" />
            <text x={textWidth / 2} y="20.5" className="tip" textAnchor="middle">
              {probeText}
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}
