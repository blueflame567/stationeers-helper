import { useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react"
import { Crosshair, Maximize2, Minus, Plus, Tags } from "lucide-react"
import { cellAt, full, recenter, size, viewAt, type Atlas, type Cell, type View } from "./atlas"
import { cartography, drawMap } from "./draw"

type Props = {
  map: Atlas
  reveal: boolean
  pin: Cell
  select: (cell: Cell) => void
  view: View
  setView: (view: View) => void
}
type Hit = { cell: Cell; u: number; v: number }

function hit(e: PointerEvent<HTMLCanvasElement>, view: View): Hit {
  const box = e.currentTarget.getBoundingClientRect()
  const u = (e.clientX - box.left) / box.width,
    v = (e.clientY - box.top) / box.height
  return { u, v, cell: cellAt(view, u, v) }
}

export default function MapCanvas({ map, reveal, pin, select, view, setView }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; view: View; moved: boolean } | null>(null)
  const [hover, setHover] = useState<Hit | null>(null)
  const [labels, setLabels] = useState(true)
  const layer = useMemo(() => cartography(map, reveal), [map, reveal])
  const { region } = map.locate(pin)
  const over = hover ? map.locate(hover.cell) : null
  const hovered = over?.region.id
  const span = size / view.zoom
  const left = (pin.x + 0.5 - view.x) / span,
    top = (pin.y + 0.5 - view.y) / span

  useLayoutEffect(() => {
    const node = canvas.current!
    const draw = () => drawMap(node, layer, view, labels, region.id, pin, hovered)
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(node)
    document.fonts.addEventListener("loadingdone", draw)
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener("loadingdone", draw)
    }
  }, [layer, view, labels, region.id, pin, hovered])

  function zoom(factor: number) {
    setHover(null)
    const target = view.zoom === 1 ? pin : cellAt(view, 0.5, 0.5)
    setView(recenter(target, Math.min(16, Math.max(1, view.zoom * factor))))
  }
  function release(e: PointerEvent<HTMLCanvasElement>) {
    const start = drag.current
    if (!start || start.id !== e.pointerId) return
    drag.current = null
    if (!start.moved && e.type === "pointerup") {
      select(hit(e, view).cell)
    }
  }
  return (
    <section className="panel map-chart" aria-label="Regional map">
      <div className="map-surface">
        <canvas
          ref={canvas}
          tabIndex={0}
          className={view.zoom > 1 ? "can-pan" : ""}
          role="application"
          aria-label={map.title + " map. Use arrow keys to move the pin. Hold Shift for larger steps."}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, view, moved: false }
            setHover(null)
          }}
          onPointerMove={(e) => {
            if (!e.isPrimary) return
            const start = drag.current
            if (start && start.id === e.pointerId) {
              const dx = e.clientX - start.x,
                dy = e.clientY - start.y
              if (Math.hypot(dx, dy) > 4) start.moved = true
              if (start.moved && view.zoom > 1) {
                const perPixel = span / e.currentTarget.clientWidth
                setView(viewAt(start.view.x - dx * perPixel, start.view.y - dy * perPixel, view.zoom))
              }
            } else if (e.pointerType !== "touch") setHover(hit(e, view))
          }}
          onPointerLeave={() => setHover(null)}
          onPointerCancel={release}
          onLostPointerCapture={release}
          onPointerUp={release}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 1
            const dx = e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0
            const dy = e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0
            if (!dx && !dy) return
            e.preventDefault()
            setHover(null)
            const cell = cellAt(full, (pin.x + dx) / size, (pin.y + dy) / size)
            select(cell)
            if (left < 0.05 || top < 0.05 || left > 0.95 || top > 0.95)
              setView(recenter(cell, view.zoom))
          }}
        />
        {left >= 0 && top >= 0 && left <= 1 && top <= 1 && (
          <span className="map-pin" style={{ left: left * 100 + "%", top: top * 100 + "%" }} />
        )}
        {hover && over && (
          <div
            className="map-tip"
            role="tooltip"
            style={{
              left: hover.u * 100 + "%",
              top: hover.v * 100 + "%",
              transform:
                "translate(" +
                (hover.u > 0.5 ? "calc(-100% - 12px)" : "12px") +
                ", " +
                (hover.v > 0.55 ? "calc(-100% - 12px)" : "12px") +
                ")",
            }}
          >
            <strong>{over.region.name}</strong>
            {reveal && <span>{map.ores[over.zone]?.join(" · ") ?? "Unmapped"}</span>}
            <small>
              X {hover.cell.x}　Y {hover.cell.y}
            </small>
          </div>
        )}
      </div>
      <div className="map-tools">
        <button aria-pressed={labels} onClick={() => setLabels(!labels)}>
          <Tags size={16} />
          Labels
        </button>
        <button
          onClick={() => setView(recenter(pin, view.zoom))}
          title="Center pin"
          aria-label="Center pin"
          disabled={view.zoom === 1}
        >
          <Crosshair size={16} />
        </button>
        <button aria-label="Zoom out" disabled={view.zoom === 1} onClick={() => zoom(0.5)}>
          <Minus size={16} />
        </button>
        <output>{view.zoom}×</output>
        <button aria-label="Zoom in" disabled={view.zoom === 16} onClick={() => zoom(2)}>
          <Plus size={16} />
        </button>
        <button disabled={view.zoom === 1} onClick={() => setView(full)}>
          <Maximize2 size={15} />
          Fit
        </button>
      </div>
    </section>
  )
}
