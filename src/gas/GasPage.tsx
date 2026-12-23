import { useState } from "react"
import {
  Calculator,
  Cylinder,
  Gauge,
  Thermometer,
  Atom,
  RotateCcw,
  Plus,
  X,
  FlaskConical,
  ArrowUpRight,
  Zap,
} from "lucide-react"
import { Numeric, Segments } from "../shared"
import { gases, phaseAt, substances } from "../physics/substances"
import { fmt } from "../physics/units"
import { transfer } from "../calculators/model"
import { mixValues } from "../calculators/mixture"
import { R, composition, solve, type Ingredient, type Variable, type State } from "./calculator"
import { readSnapshot, useSnapshot, isRecord, inRange } from "../storage"
import "./gas.css"

const fields = {
  pressure: { label: "Pressure", Icon: Gauge, units: ["kPa", "MPa"], formula: "nRT / V" },
  volume: { label: "Volume", Icon: Cylinder, units: ["L", "m³"], formula: "nRT / P" },
  moles: { label: "Amount", Icon: Atom, units: ["mol", "kmol"], formula: "PV / RT" },
  temperature: { label: "Temperature", Icon: Thermometer, units: ["K", "°C"], formula: "PV / nR" },
}
type Units = Record<Variable, string>
const initialUnits: Units = { pressure: "kPa", volume: "L", moles: "mol", temperature: "°C" }
const vessels = [
  ["Gas pipe", 10],
  ["Gas canister", 64],
  ["Portable tank", 790],
  ["Small tank", 6000],
  ["Large tank", 50000],
] as const
const recipes: Record<string, Ingredient[]> = {
  "Air (21/79)": [
    { id: "oxygen", parts: 21 },
    { id: "nitrogen", parts: 79 },
  ],
  "Pumped gas fuel": [
    { id: "methane", parts: 2 },
    { id: "oxygen", parts: 1 },
  ],
  "Pure oxygen": [{ id: "oxygen", parts: 1 }],
}
const initial = solve("moles", { pressure: 101.325, temperature: 293.15, volume: 6000, moles: 0 })
const initialRecipe = "Air (21/79)"
const variables = Object.keys(fields) as Variable[]

function conversion(unit: string) {
  const scale = ["MPa", "m³", "kmol"].includes(unit) ? 1000 : 1
  const offset = unit === "°C" ? 273.15 : 0
  return { show: (n: number) => n / scale - offset, base: (n: number) => (n + offset) * scale }
}

type Calculation = { target: Variable; state: State; units: Units; mix: Ingredient[]; recipe: string }
function validCalculation(v: unknown): v is Calculation {
  if (!isRecord(v)) return false
  const { target, state, units, mix, recipe } = v
  if (
    typeof target !== "string" ||
    !Object.hasOwn(fields, target) ||
    !isRecord(state) ||
    !isRecord(units)
  )
    return false
  for (const key of variables) {
    const unit = units[key]
    if (
      typeof unit !== "string" ||
      !fields[key].units.includes(unit) ||
      !inRange(state[key], Number.MIN_VALUE, Number.MAX_VALUE)
    )
      return false
  }
  if (typeof recipe !== "string" || (recipe !== "Custom" && !Object.hasOwn(recipes, recipe)))
    return false
  if (!Array.isArray(mix) || !mix.length || mix.length > gases.length) return false
  return (
    mix.every((m) => isRecord(m) && gases.some((g) => g.id === m.id) && inRange(m.parts, 0, 1e6)) &&
    new Set(mix.map((m) => m.id)).size === mix.length
  )
}
function restoreCalculator() {
  const saved = readSnapshot("gas:1", validCalculation)
  if (saved) {
    try {
      return { ...saved, state: solve(saved.target, saved.state) }
    } catch {
      /* invalid derived result */
    }
  }
}
export default function GasPage() {
  const [saved] = useState(restoreCalculator)
  const [target, setTarget] = useState<Variable>(saved?.target ?? "moles")
  const [state, setState] = useState(saved?.state ?? initial)
  const [units, setUnits] = useState(saved?.units ?? initialUnits)
  const [mix, setMix] = useState(saved?.mix ?? recipes[initialRecipe])
  const [recipe, setRecipe] = useState(saved?.recipe ?? initialRecipe)
  const failed = useSnapshot("gas:1", { target, state, units, mix, recipe })
  const rows = composition(mix, state)
  const energy = rows.reduce((v, r) => v + r.energy, 0)
  const available = gases.filter((g) => !mix.find((m) => m.id === g.id))
  const result = conversion(units[target]).show(state[target])
  function edit(m: Ingredient[]) {
    setMix(m)
    setRecipe("Custom")
  }
  function reset() {
    setTarget("moles")
    setState(initial)
    setUnits(initialUnits)
    setMix(recipes[initialRecipe])
    setRecipe(initialRecipe)
  }
  return (
    <div className="gas-layout">
      <section className="panel gas-law">
        <div className="between">
          <h2>
            <Calculator />
            Ideal gas law
          </h2>
          <button className="text-action" onClick={reset}>
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
        {failed && (
          <p className="notice">
            Browser storage is unavailable. This calculation will only last until you leave.
          </p>
        )}
        <div className="target">
          <h3>Solve for</h3>
          <select
            aria-label="Solve for"
            value={target}
            onChange={(e) => {
              const next = e.target.value as Variable
              setTarget(next)
              setState(solve(next, state))
            }}
          >
            {variables.map((v) => (
              <option key={v} value={v}>
                {fields[v].label}
              </option>
            ))}
          </select>
        </div>
        {variables
          .filter((v) => v !== target)
          .map((v) => {
            const { label, Icon, units: options } = fields[v]
            const unit = units[v],
              { show, base } = conversion(unit)
            return (
              <div key={v}>
                <div className="between">
                  <div className="field-label">
                    <Icon />
                    {label}
                  </div>
                  {v === "volume" && (
                    <select
                      className="volume-preset"
                      aria-label="Container preset"
                      value={vessels.find(([, n]) => n === state.volume)?.[1] ?? ""}
                      onChange={(e) => {
                        if (e.target.value)
                          setState(solve(target, { ...state, volume: +e.target.value }))
                      }}
                    >
                      <option value="">Custom volume</option>
                      {vessels.map(([name, n]) => (
                        <option key={n} value={n}>
                          {name} · {fmt(n)} L
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <Numeric
                  label={label}
                  value={show(state[v])}
                  min={show(0.000001)}
                  max={show(1e9)}
                  digits={8}
                  onChange={(n) => setState(solve(target, { ...state, [v]: base(n) }))}
                >
                  <Segments
                    label={label + " unit"}
                    value={unit}
                    options={options}
                    onChange={(u) => setUnits({ ...units, [v]: u })}
                  />
                </Numeric>
              </div>
            )
          })}
        <div className="answer">
          <div className="between">
            <h3>{fields[target].label}</h3>
            <Segments
              label={fields[target].label + " unit"}
              value={units[target]}
              options={fields[target].units}
              onChange={(u) => setUnits({ ...units, [target]: u })}
            />
          </div>
          <output aria-live="polite">
            {fmt(result, 5)} <small>{units[target]}</small>
          </output>
          <div>
            {fields[target].formula} &nbsp;·&nbsp; R = {R} kPa·L/mol·K
          </div>
        </div>
      </section>
      <section className="panel mixture">
        <div className="between">
          <h2>
            <FlaskConical />
            Gas mixture
          </h2>
          <select
            aria-label="Mixture preset"
            value={recipe}
            onChange={(e) => {
              setRecipe(e.target.value)
              if (recipes[e.target.value]) setMix(recipes[e.target.value])
            }}
          >
            {Object.keys(recipes).map((name) => (
              <option key={name}>{name}</option>
            ))}
            <option>Custom</option>
          </select>
        </div>
        <p>Enter relative parts for each gas. The calculator scales them to 100%.</p>
        <div className="composition-bar" aria-hidden="true">
          {rows.map(({ gas, ratio }) => (
            <div key={gas.id} style={{ background: gas.color, width: ratio * 100 + "%" }} />
          ))}
        </div>
        <div className="mix-row mix-head">
          <span>Gas</span>
          <span>Parts</span>
          <span>Share</span>
          <span>Amount</span>
          <span>Partial pressure</span>
        </div>
        {mix.map(({ id, parts }, i) => {
          const gas = gases.find((g) => g.id === id)!
          const row = rows[i]
          const s = substances.find((g) => g.id === id)
          const phase = s ? phaseAt(s, state.temperature, state.pressure) : "Gas"
          const canProbe = s && state.temperature <= 10000 && state.pressure <= 1e9
          return (
            <div className="mix-row" key={id}>
              <div className="ingredient">
                <div className="choose-gas">
                  <i style={{ background: gas.color }} />
                  <select
                    aria-label={"Gas " + (i + 1)}
                    value={id}
                    onChange={(e) =>
                      edit(mix.map((m, j) => (j === i ? { ...m, id: e.target.value } : m)))
                    }
                  >
                    {gases.map((g) => (
                      <option value={g.id} key={g.id} disabled={g.id !== id && !available.includes(g)}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                {parts > 0 &&
                  (canProbe ? (
                    <a
                      className={phase}
                      title={"View " + gas.name + " phase diagram"}
                      href={"/?gas=" + id + "&k=" + state.temperature + "&p=" + state.pressure}
                    >
                      {phase}
                      <ArrowUpRight size={13} />
                    </a>
                  ) : (
                    <span className={phase}>{phase}</span>
                  ))}
              </div>
              <Numeric
                label={gas.name + " parts"}
                value={parts}
                max={1e6}
                onChange={(n) => edit(mix.map((m, j) => (j === i ? { ...m, parts: n } : m)))}
              >
                {null}
              </Numeric>
              <span>{row ? fmt(row.ratio * 100) + "%" : "—"}</span>
              <span>{row ? fmt(row.moles, 3) + " mol" : "—"}</span>
              <span>{row ? fmt(row.partial, 3) + " kPa" : "—"}</span>
              <button
                className="icon"
                aria-label={"Remove " + gas.name}
                disabled={mix.length <= 1}
                onClick={() => edit(mix.filter((_, j) => j !== i))}
              >
                <X />
              </button>
            </div>
          )
        })}
        {rows.length === 0 && (
          <p className="notice">Give at least one gas a positive number of parts.</p>
        )}
        <button
          className="outlined add-gas"
          disabled={!available.length}
          onClick={() => edit([...mix, { id: available[0].id, parts: 1 }])}
        >
          <Plus size={16} />
          Add gas
        </button>
        <div className="mixture-energy">
          <Zap size={18} />
          Thermal energy <strong>{rows.length ? fmt(energy / 1000) + " kJ" : "—"}</strong>
        </div>
        {rows.length > 0 && (
          <a
            className="text-action"
            href={transfer("pipes", {
              ...mixValues("p", Object.fromEntries(rows.map((r) => [r.gas.id, r.ratio]))),
              pmix: "Custom",
              pressure: String(state.pressure),
              temp: String(state.temperature),
              cold: "",
            })}
          >
            Check pipe safety <ArrowUpRight size={16} />
          </a>
        )}
        <p className="mix-note">
          Values assume all components remain gaseous. Phase links use total gas pressure. Condensation,
          freezing and reactions change the final mixture.
        </p>
      </section>
    </div>
  )
}
