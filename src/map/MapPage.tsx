import { useEffect, useMemo, useState, type CSSProperties } from "react"
import { Earth, Eye, EyeOff, MapPin, MousePointer2, Pickaxe, Search, ChevronRight } from "lucide-react"
import { useStored } from "../shared"
import { isRecord, inRange } from "../storage"
import { full, indexWorld, recenter, size, worldIds, worlds, type World, type Cell } from "./atlas"
import { planetColors, zoneColor } from "./draw"
import MapCanvas from "./MapCanvas"
import "./map.css"

function validPin(value: unknown): value is Cell {
  return (
    isRecord(value) && [value.x, value.y].every((n) => Number.isInteger(n) && inRange(n, 0, size - 1))
  )
}

function Survey({ id, reveal }: { id: World; reveal: boolean }) {
  const map = useMemo(() => indexWorld(id), [id])
  const [pin, select] = useStored<Cell>("pin:1:" + id, { x: size / 2, y: size / 2 }, validPin)
  const [view, setView] = useState(full)
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const { region, zone } = map.locate(pin)
  const filtered = map.regions.filter((r) => r.name.toLowerCase().includes(query.trim().toLowerCase()))
  function find(cell: Cell) {
    select(cell)
    setView(recenter(cell, Math.max(view.zoom, 2)))
    setOpen(false)
    setQuery("")
  }
  return (
    <>
      <MapCanvas {...{ map, reveal, pin, select, view, setView }} />
      <aside className="panel map-info">
        <div
          className="region-picker"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false)
          }}
        >
          <Search size={16} />
          <input
            type="search"
            aria-label="Find a region"
            placeholder={"Search " + map.regions.length + " regions"}
            value={query}
            autoComplete="off"
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onChange={(e) => {
              setOpen(true)
              setQuery(e.target.value)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && filtered.length && open) find(filtered[0].anchor)
            }}
          />
          {open && (
            <div className="region-menu">
              {!filtered.length && <p>No matching regions</p>}
              {filtered.map((r) => (
                <button key={r.id} onClick={() => find(r.anchor)}>
                  {r.name}
                  <ChevronRight size={14} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="map-place" aria-live="polite">
          <div className="between">
            <span>
              <MapPin size={15} /> Pinned region
            </span>
            <small>
              X {pin.x} · Y {pin.y}
            </small>
          </div>
          <h2>{region.name}</h2>
        </div>
        {reveal ? (
          <div className="deposits">
            <div className="pin-ore">
              <Pickaxe size={18} />
              <div>
                <span>At the pin</span>
                <strong>{map.ores[zone]?.join(" · ") ?? "Unmapped"}</strong>
              </div>
            </div>
            <div className="between">
              <h3>All mining zones</h3>
              <small>Area</small>
            </div>
            <ul aria-label="Mining zones in this region">
              {region.zones.map((z) => {
                const share = (z.cells / region.cells) * 100
                return (
                  <li key={z.id}>
                    <div className="between">
                      <span>
                        <i style={{ background: zoneColor(z.id) }} />
                        {z.ores.join(" + ") || "Unmapped"}
                      </span>
                      <small>
                        {share < 0.1
                          ? "<0.1"
                          : share > 99.9 && share < 100
                            ? ">99.9"
                            : Number(share.toFixed(1))}
                        %
                      </small>
                    </div>
                    <div className="area-bar">
                      <div style={{ width: share + "%", background: zoneColor(z.id) }} />
                    </div>
                  </li>
                )
              })}
            </ul>
            <p>Percentages show how much of this region each zone covers. Ore yield varies.</p>
          </div>
        ) : (
          <div className="ore-locked">
            <EyeOff size={23} />
            <h3>Mining zones hidden</h3>
            <p>
              Turn on <b>Show ores</b> to inspect local deposits and compare the zones in this region.
            </p>
          </div>
        )}
        <p className="map-hint">
          <MousePointer2 size={16} />
          Click or tap to pin a location. Zoom in and drag to explore.
        </p>
      </aside>
    </>
  )
}

export default function MapPage() {
  const [world, setWorld] = useStored<World>(
    "map-world",
    "mars",
    (v): v is World => typeof v === "string" && Object.hasOwn(worlds, v),
  )
  const [reveal, setReveal] = useState(false)
  useEffect(() => {
    const hide = () => setReveal(false)
    window.addEventListener("pagehide", hide)
    return () => window.removeEventListener("pagehide", hide)
  }, [])
  const Icon = reveal ? Eye : EyeOff
  return (
    <div className="map-layout">
      <section className="panel world-picker" aria-label="Worlds">
        <h2>
          <Earth />
          Worlds
        </h2>
        {worldIds.map((id) => {
          const [name, place] = worlds[id].title.split(": ")
          return (
            <button key={id} onClick={() => setWorld(id)} aria-pressed={id === world}>
              <span className="planet" style={{ "--planet": planetColors[id] } as CSSProperties} />
              <span>
                {name}
                <small>{place}</small>
              </span>
            </button>
          )
        })}
        <select aria-label="World" value={world} onChange={(e) => setWorld(e.target.value as World)}>
          {worldIds.map((id) => (
            <option value={id} key={id}>
              {worlds[id].title}
            </option>
          ))}
        </select>
      </section>
      <button
        className="panel ore-switch"
        role="switch"
        aria-label="Show ores"
        aria-checked={reveal}
        onClick={() => setReveal(!reveal)}
      >
        <Icon size={19} />
        <span>
          Show ores<small>Mining spoilers</small>
        </span>
        <i />
      </button>
      <Survey key={world} id={world} reveal={reveal} />
    </div>
  )
}
