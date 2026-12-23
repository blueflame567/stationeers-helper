import { substances } from "../physics/substances"
import type { TempUnit, PressureUnit } from "../physics/units"
import { readSnapshot, isRecord, inRange } from "../storage"
import { fit, type Zoom } from "./axes"
import type { Point, Scale } from "./Chart"

export const defaults = { k: 140, p: 101.325 }
type Diagram = {
  ids: string[]
  point: Point
  tUnit: TempUnit
  pUnit: PressureUnit
  scale: Scale
  xZoom: Zoom
  yZoom: Zoom
  snap: boolean
  showZoom: boolean
  panSelected: boolean
}

function isZoom(v: unknown) {
  return (
    isRecord(v) &&
    typeof v.factor === "number" &&
    [1, 2, 4, 8, 16, 32, 64].includes(v.factor) &&
    inRange(v.center, 0, 1e10) &&
    (v.panned === undefined || typeof v.panned === "boolean")
  )
}

function isDiagram(v: unknown): v is Diagram {
  if (!isRecord(v)) return false
  const { ids, point, tUnit, pUnit, scale, xZoom, yZoom, snap, showZoom, panSelected } = v
  return (
    Array.isArray(ids) &&
    ids.length <= substances.length &&
    ids.every((id) => substances.some((s) => s.id === id)) &&
    new Set(ids).size === ids.length &&
    isRecord(point) &&
    inRange(point.k, 0, 10000) &&
    inRange(point.p, 0, 1e9) &&
    (tUnit === "K" || tUnit === "°C") &&
    (pUnit === "kPa" || pUnit === "MPa") &&
    (scale === "Linear" || (scale === "Log" && point.p >= 1)) &&
    isZoom(xZoom) &&
    isZoom(yZoom) &&
    typeof snap === "boolean" &&
    typeof showZoom === "boolean" &&
    typeof panSelected === "boolean"
  )
}

export function restoreDiagram(): Diagram {
  const params = new URLSearchParams(location.search)
  const gas = substances.find((s) => s.id === params.get("gas"))
  const k = Number(params.get("k")),
    p = Number(params.get("p"))
  const linked = k > 0 && k <= 10000 && p > 0 && p <= 1e9
  if (!gas && !linked) {
    const saved = readSnapshot("phase:1", isDiagram)
    if (saved) return saved
  }
  return {
    ids: [(gas ?? substances[0]).id],
    point: linked ? { k, p } : defaults,
    tUnit: "K",
    pUnit: "kPa",
    scale: linked && p < 1 ? "Linear" : "Log",
    xZoom: fit,
    yZoom: fit,
    snap: false,
    showZoom: false,
    panSelected: false,
  }
}
