import { useEffect, useState } from "react"
import {
  Activity,
  Crosshair,
  FlaskConical,
  Gauge,
  Hand,
  Magnet,
  Maximize2,
  Minus,
  Minimize2,
  Plus,
  ZoomIn,
  MousePointer2,
  RotateCcw,
  Snowflake,
  Thermometer,
  ThermometerSun,
  Waves,
  Zap,
} from "lucide-react"
import CompareSelect from "./CompareSelect"
import { axisWindow, fit, type Zoom } from "./axes"
import {
  boiling,
  chartExtent,
  phaseAt,
  saturation,
  substances,
  type Substance,
} from "../physics/substances"
import {
  displayPressure,
  displayTemp,
  fmt,
  kelvin,
  pressureKPa,
  round,
  type PressureUnit,
  type TempUnit,
} from "../physics/units"
import { Numeric, Range, Segments } from "../shared"
import { useSnapshot } from "../storage"
import { defaults, restoreDiagram } from "./session"
import Chart, { phases, type Point, type Scale } from "./Chart"
import "./phase.css"

function ZoomControl({
  label,
  zoom,
  value,
  change,
}: {
  label: string
  zoom: Zoom
  value: number
  change: (z: Zoom) => void
}) {
  return (
    <div role="group" aria-label={label + " zoom"} className="zoom-control">
      <span>{label}</span>
      <button
        disabled={zoom.factor === 1}
        onClick={() => change({ center: value, factor: zoom.factor / 2 })}
        aria-label={"Zoom out " + label}
      >
        <Minus size={15} />
      </button>
      <output>{zoom.factor}×</output>
      <button
        disabled={zoom.factor === 64}
        onClick={() => change({ center: value, factor: zoom.factor * 2 })}
        aria-label={"Zoom in " + label}
      >
        <Plus size={15} />
      </button>
    </div>
  )
}

function ParticleBox({ phase }: { phase: keyof typeof phases }) {
  const points =
    phase === "Gas"
      ? [
          [35, 37],
          [53, 25],
          [75, 43],
          [88, 27],
          [94, 57],
          [41, 66],
          [60, 51],
          [71, 75],
          [95, 80],
          [55, 87],
          [23, 53],
          [65, 12],
          [78, 58],
          [80, 90],
        ]
      : Array.from({ length: 36 }, (_, i) => {
          const u = i % 4,
            v = Math.floor(i / 4) % 3,
            z = Math.floor(i / 12)
          return [
            56 + u * 11 - v * 14 + (phase === "Solid" ? 0 : 4 * Math.cos(i * 3)),
            52 +
              u * 5 +
              v * 7 -
              z * (phase === "Solid" ? 16 : 10) +
              (phase === "Solid" ? 0 : 4 * Math.sin(i * 5)),
          ]
        })
  return (
    <svg className="particles" viewBox="0 0 120 108" aria-hidden="true">
      <defs>
        <radialGradient id="orb" cx=".32" cy=".25" r=".8">
          <stop stopColor="white" />
          <stop offset=".38" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".35" />
        </radialGradient>
      </defs>
      <path
        d="M60 2 108 25 108 80 60 104 12 80 12 25 Z M12 25 60 50 108 25 M60 50V104"
        fill="currentColor"
        fillOpacity=".045"
        stroke="currentColor"
        strokeOpacity=".47"
      />
      <path
        d="M60 2V56L12 80 M60 56 108 80"
        fill="none"
        stroke="currentColor"
        strokeOpacity=".35"
        strokeDasharray="3 3"
      />
      {points.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 3.3 : 4.2} fill="url(#orb)" />
      ))}
    </svg>
  )
}
function Properties({ s, tUnit, pUnit }: { s: Substance; tUnit: TempUnit; pUnit: PressureUnit }) {
  const metrics = [
    [Snowflake, "Freezing point", fmt(round(displayTemp(s.freeze, tUnit), 2)), tUnit],
    [Gauge, "Min. liquid pressure", fmt(displayPressure(s.min, pUnit), pUnit === "kPa" ? 2 : 4), pUnit],
    [ThermometerSun, "Max. liquid temp.", fmt(displayTemp(s.critical, tUnit)), tUnit],
    [Activity, "Specific heat", fmt(s.heat), "J/mol·K"],
    [Zap, "Latent heat", fmt(s.latent), "J/mol"],
  ] as const
  return (
    <section className="panel properties">
      <h2>
        <FlaskConical />
        {s.name} properties
      </h2>
      <div className="property-list">
        {metrics.map(([Icon, label, value, unit]) => (
          <div className="metric" key={label}>
            <div>
              <Icon size={16} />
              {label}
            </div>
            <strong>
              {value} <small>{unit}</small>
            </strong>
          </div>
        ))}
      </div>
    </section>
  )
}
// A link sets the starting conditions only. Reload later edits from local storage.
function clearLinkedConditions() {
  if (!location.search) return
  const url = new URL(location.href)
  if (!["gas", "k", "p"].some((key) => url.searchParams.has(key))) return
  for (const key of ["gas", "k", "p"]) url.searchParams.delete(key)
  history.replaceState(history.state, "", url)
}

export default function PhasePage() {
  const [saved] = useState(restoreDiagram)
  const [selected, setSelected] = useState(() =>
    saved.ids.map((id) => substances.find((a) => a.id === id)!),
  )
  const empty = selected.length === 0
  const s = selected[0] ?? substances[0]
  function activate(active: Substance) {
    if (active !== s) setSelected([active, ...selected.filter((other) => other !== active)])
  }
  const comparing = selected.length > 1
  const [point, setPoint] = useState<Point>(saved.point)
  const [tUnit, setTemp] = useState<TempUnit>(saved.tUnit)
  const [pUnit, setPressure] = useState<PressureUnit>(saved.pUnit)
  const [scale, setScale] = useState<Scale>(saved.scale)
  const [expanded, setExpanded] = useState(false)
  const [showZoom, setShowZoom] = useState(saved.showZoom)
  const [xZoom, setXZoom] = useState(saved.xZoom)
  const [yZoom, setYZoom] = useState(saved.yZoom)
  const [panSelected, setPanSelected] = useState(saved.panSelected)
  const [snap, setSnap] = useState(saved.snap)
  const failed = useSnapshot(
    "phase:1",
    {
      ids: selected.map((a) => a.id),
      point,
      tUnit,
      pUnit,
      scale,
      xZoom,
      yZoom,
      snap,
      showZoom,
      panSelected,
    },
    clearLinkedConditions,
  )
  const zoomed = xZoom.factor > 1 || yZoom.factor > 1
  const panMode = zoomed && panSelected
  function setAxes(x: Zoom, y: Zoom) {
    setXZoom(x)
    setYZoom(y)
    if (x.factor === 1 && y.factor === 1) setPanSelected(false)
  }
  function fitAxes() {
    setAxes(fit, fit)
  }
  useEffect(() => {
    if (!expanded) return
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") setExpanded(false)
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [expanded])
  const { k, p } = point
  const phase = phaseAt(s, k, p)
  const Icon = phases[phase]
  const boil = boiling(s, p)
  const extent = empty ? chartExtent(s) : Math.max(...selected.map(chartExtent))
  const maxK = Math.max(extent, k > extent ? Math.ceil(k / 100) * 100 : 0)
  const linearBase = empty ? 7000 : Math.max(...selected.map((a) => a.max)) + 1000
  const maxP =
    scale === "Log"
      ? Math.max(60000, 10 ** Math.ceil(Math.log10(p || 1)))
      : Math.max(linearBase, Math.ceil(p / 1000) * 1000)
  const tempAxis = axisWindow(maxK, k, xZoom)
  const pressureAxis = axisWindow(maxP, p, yZoom, scale === "Log")
  const temperature = (n: number) => setPoint({ ...point, k: round(kelvin(n, tUnit), 6) })
  const pressure = (n: number) => {
    const next = pressureKPa(n, pUnit)
    if (next < 1) setScale("Linear")
    setPoint({ ...point, p: next })
  }
  function reset() {
    fitAxes()
    setSnap(false)
    setPoint(defaults)
    setScale("Log")
    setTemp("K")
    setPressure("kPa")
  }
  return (
    <>
      {failed && (
        <p className="notice">
          Browser storage is unavailable. This diagram will only last until you leave.
        </p>
      )}
      <div className={"phase-layout" + (expanded ? " expanded" : "")}>
        <section className="panel diagram">
          <div className="chart-top between">
            <CompareSelect
              selected={selected}
              change={(next) => {
                setSelected(next)
                fitAxes()
              }}
            />
            <div className="chart-actions">
              <Segments<Scale>
                label="Pressure scale"
                value={scale}
                options={["Linear", "Log"]}
                onChange={(v) => {
                  if (v === "Log" && p < 1) setPoint({ ...point, p: 1 })
                  setScale(v)
                }}
              />
              <button
                className="icon outlined"
                title="Axis zoom"
                aria-label="Axis zoom"
                aria-expanded={showZoom}
                aria-pressed={zoomed}
                onClick={() => {
                  setShowZoom(!showZoom)
                  setPanSelected(false)
                }}
              >
                <ZoomIn />
              </button>
              <button
                className="icon outlined"
                title={expanded ? "Exit expanded view" : "Expand chart"}
                aria-label={expanded ? "Exit expanded view" : "Expand chart"}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? <Minimize2 /> : <Maximize2 />}
              </button>
            </div>
          </div>
          {showZoom && (
            <div className="zoom-tools">
              <ZoomControl label="X" zoom={xZoom} value={k} change={(x) => setAxes(x, yZoom)} />
              <ZoomControl label="Y" zoom={yZoom} value={p} change={(y) => setAxes(xZoom, y)} />
              <button
                className="outlined pan-toggle"
                disabled={!zoomed || empty}
                aria-pressed={panMode}
                title={zoomed ? "Drag the chart with a finger or mouse" : "Zoom in to pan"}
                onClick={() => setPanSelected(!panMode)}
              >
                <Hand size={15} /> Pan
              </button>
              <button className="text-action" onClick={fitAxes}>
                <RotateCcw size={14} />
                Fit
              </button>
            </div>
          )}
          {empty ? (
            <div className="plot empty-plot">
              <FlaskConical size={36} />
              <h2>No substances selected</h2>
              <p>Choose a substance above to plot its phase boundaries.</p>
              <button className="outlined" onClick={() => setSelected([substances[0]])}>
                Show oxygen
              </button>
            </div>
          ) : (
            <>
              <Chart
                {...{ s, selected, point, tempAxis, pressureAxis, tUnit, pUnit, scale, panMode, snap }}
                onPan={setAxes}
                onCenter={() =>
                  setAxes({ factor: xZoom.factor, center: k }, { factor: yZoom.factor, center: p })
                }
                onChange={(next, active) => {
                  setPoint(next)
                  if (active) activate(active)
                }}
              />
              <div className="chart-footer between">
                {comparing ? (
                  <div className="legend">
                    <span>Dashed · Freezing</span>
                    <span>Solid · Vapor curve</span>
                  </div>
                ) : (
                  <div className="legend">
                    {Object.keys(phases).map((name) => (
                      <span key={name}>
                        <i className={name} />
                        {name}
                      </span>
                    ))}
                  </div>
                )}
                <button
                  className="outlined snap-toggle"
                  aria-pressed={snap}
                  title={
                    comparing
                      ? "Snap to the nearest boundary or intersection"
                      : "Snap to " + s.name + " phase boundaries"
                  }
                  onClick={() => {
                    setSnap(!snap)
                    setPanSelected(false)
                  }}
                >
                  <Magnet size={15} /> Snap
                </button>
                <span>
                  {panMode ? <Hand size={14} /> : <MousePointer2 size={14} />}
                  {panMode
                    ? "Drag to pan · Turn Pan off to probe"
                    : snap
                      ? comparing
                        ? "Drag to snap · ◇ Intersection"
                        : "Drag along " + s.name + " boundaries"
                      : zoomed
                        ? "Drag to probe · Middle-drag to pan"
                        : "Click or drag to move the probe"}
                </span>
              </div>
            </>
          )}
        </section>
        <section className="panel probe">
          <div className="between">
            <h2>
              <Crosshair />
              State probe
            </h2>
            <button className="text-action" onClick={reset}>
              <RotateCcw size={14} />
              Reset
            </button>
          </div>
          <div className="probe-field">
            <div className="field-label">
              <Thermometer />
              Temperature
            </div>
            <Numeric
              label="Temperature"
              value={displayTemp(k, tUnit)}
              min={displayTemp(0, tUnit)}
              max={displayTemp(10000, tUnit)}
              onChange={temperature}
            >
              <Segments<TempUnit>
                label="Temperature unit"
                value={tUnit}
                options={["K", "°C"]}
                onChange={setTemp}
              />
            </Numeric>
            <Range
              label="Adjust temperature"
              value={k / maxK}
              onChange={(v) => setPoint({ ...point, k: round(v * maxK) })}
            />
          </div>
          <div className="probe-field">
            <div className="field-label">
              <Gauge />
              Pressure
            </div>
            <Numeric
              label="Pressure"
              value={displayPressure(p, pUnit)}
              digits={pUnit === "MPa" ? 6 : 3}
              max={displayPressure(1e9, pUnit)}
              onChange={pressure}
            >
              <Segments<PressureUnit>
                label="Pressure unit"
                value={pUnit}
                options={["kPa", "MPa"]}
                onChange={setPressure}
              />
            </Numeric>
            <Range
              label="Adjust pressure"
              value={scale === "Log" ? Math.log(p) / Math.log(maxP) : p / maxP}
              onChange={(v) =>
                setPoint({ ...point, p: round(scale === "Log" ? maxP ** v : v * maxP, 3) })
              }
            />
          </div>
          {empty ? (
            <p>Choose one or more substances to see their phase at this temperature and pressure.</p>
          ) : (
            <>
              {comparing ? (
                <div className="comparison">
                  {selected.map((a) => (
                    <button
                      key={a.id}
                      aria-pressed={a === s}
                      title={"Show " + a.name + " properties"}
                      onClick={() => activate(a)}
                    >
                      <i style={{ background: a.color }} />
                      {a.name}
                      <span className={phaseAt(a, k, p)}>{phaseAt(a, k, p)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className={"phase-result " + phase} aria-live="polite">
                  <div>
                    <span>Current phase</span>
                    <strong>
                      <Icon />
                      {phase}
                    </strong>
                  </div>
                  <ParticleBox phase={phase} />
                </div>
              )}
              <div className="thresholds">
                <div className="boiling">
                  <span>
                    <Waves size={16} />
                    Boiling point
                  </span>
                  <strong>
                    {boil === null ? "Below min. pressure" : fmt(displayTemp(boil, tUnit)) + " " + tUnit}
                  </strong>
                </div>
                <div className="boiling">
                  <span>
                    <Gauge size={16} />
                    Vapor pressure
                  </span>
                  <strong>
                    {k < s.freeze
                      ? "Below freezing"
                      : k > s.critical
                        ? "Above liquid limit"
                        : fmt(displayPressure(saturation(s, k), pUnit), pUnit === "kPa" ? 3 : 6) +
                          " " +
                          pUnit}
                  </strong>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
      {selected
        .filter((a) => a.liquidOnly)
        .map((a) => (
          <p key={a.id} className="notice">
            {a.name} evaporates into{" "}
            {a.id === "alcohol" ? "methane" : a.id === "salt" ? "pollutant" : "steam"}. Its curve
            describes evaporation only.
          </p>
        ))}
      {!empty && <Properties {...{ s, tUnit, pUnit }} />}
    </>
  )
}
