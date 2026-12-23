import { useState } from "react"
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  RotateCcw,
  TriangleAlert,
  SlidersHorizontal,
  Info,
  ArrowDownToLine,
} from "lucide-react"
import { isRecord, readSnapshot, useSnapshot } from "../storage"
import { gameBuild } from "../physics/substances"
import { displayTemp, kelvin, displayPressure, pressureKPa, round } from "../physics/units"
import { Segments } from "../shared"
import { type Entry } from "./catalog"
import { active, calculate, check, fmt, type Field, type Values, type Result } from "./model"
import { incoming, tools } from "./tools"
import "./calculators.css"

function load(entry: Entry) {
  const tool = tools[entry.slug]
  const saved =
    readSnapshot("calculator:1:" + entry.slug, (raw): raw is Values => {
      if (
        !isRecord(raw) ||
        Object.keys(raw).length > 150 ||
        Object.values(raw).some((x) => typeof x !== "string" || x.length > 80)
      )
        return false
      const draft = raw as Values
      const fields = tool.sections(draft).flatMap((s) => s.fields)
      return fields.every(
        (f) =>
          !f.options || draft[f.key] === undefined || f.options.some((o) => o.value === draft[f.key]),
      )
    }) ?? {}
  try {
    const values = incoming(entry.slug, location.hash)
    return { saved, preview: values ? { ...saved, ...values } : undefined, invalid: false }
  } catch {
    return { saved, preview: undefined, invalid: true }
  }
}

function Readout({ result, error }: { result?: Result; error: string }) {
  if (!result)
    return (
      <aside className="panel calc-readout calc-invalid" role="status">
        <h2>
          <Info />
          Check your inputs
        </h2>
        <p>{error}</p>
      </aside>
    )
  const { headline, value, rows, advice, warning, meter, link } = result
  return (
    <aside className="panel calc-readout" data-warning={!!warning}>
      <div className="calc-answer" role="status">
        <span>{headline}</span>
        <strong>{value}</strong>
        {meter && (
          <div className="calc-meter">
            <div>
              <span>{meter.label}</span>
              <b>{fmt(meter.fraction * 100, 1)}%</b>
            </div>
            <div>
              <i style={{ width: Math.min(meter.fraction * 100, 100) + "%" }} />
            </div>
          </div>
        )}
      </div>
      <dl>
        {rows.map(([label, reading]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{reading}</dd>
          </div>
        ))}
      </dl>
      <div className="calc-advice">
        <h3>
          {warning ? <TriangleAlert size={18} /> : <CheckCircle2 size={18} />}
          {warning ? "Check these conditions" : "Next steps"}
        </h3>
        {Array.from(new Set(advice)).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      {link && (
        <a href={link.href} className="primary">
          {link.text}
          <ArrowRight size={15} />
        </a>
      )}
      <details>
        <summary>
          How this works <ChevronDown size={15} />
        </summary>
        <p>{result.formula}</p>
        <a
          href="https://github.com/blueflame567/stationeers-helper/blob/main/docs/game-data.md#calculator-data"
          target="_blank"
          rel="noreferrer"
        >
          Game data · {gameBuild}
        </a>
      </details>
    </aside>
  )
}

export default function CalculatorPage({ entry }: { entry: Entry }) {
  const tool = tools[entry.slug]
  const [init] = useState(() => load(entry))
  const [draft, setDraft] = useState<Values>(init.saved)
  const [preview, setPreview] = useState(init.preview)
  const [invalid, setInvalid] = useState(init.invalid)
  const failed = useSnapshot("calculator:1:" + entry.slug, draft)
  const data = preview ?? draft
  const sections = tool.sections(data)
  const fields = sections.flatMap((s) => s.fields)
  const values = active(fields, data)
  let result: Result | undefined,
    error = ""
  try {
    result = calculate(tool, data)
  } catch (e) {
    error = (e as Error).message
  }
  function setInputs(next: Values) {
    if (preview) setPreview(next)
    else setDraft(next)
  }
  function update(f: Field, value: string) {
    const next = { ...data, [f.key]: value, ...f.options?.find((o) => o.value === value)?.apply }
    for (const field of fields) {
      if (field.options?.some((o) => o.apply && Object.hasOwn(o.apply, f.key)))
        next[field.key] = "Custom"
    }
    setInputs(next)
  }
  function leavePreview() {
    setPreview(undefined)
    setInvalid(false)
    history.replaceState(null, "", location.pathname)
  }
  const tempUnit = data.tempUnit === "°C" ? "°C" : "K"
  const pressureUnit = data.pressureUnit === "MPa" ? "MPa" : "kPa"
  function input(f: Field) {
    const val = values[f.key]
    const unit = f.unit === "K" ? tempUnit : f.unit === "kPa" ? pressureUnit : f.unit
    const show = (n: number) =>
      unit === "°C" ? round(displayTemp(n, unit), 9) : unit === "MPa" ? displayPressure(n, unit) : n
    const base = (s: string) =>
      s === ""
        ? s
        : unit === "°C"
          ? String(round(kelvin(+s, unit), 9))
          : unit === "MPa"
            ? String(pressureKPa(+s, unit))
            : s
    return (
      <label className="calc-input" key={f.key}>
        <span>{f.label}</span>
        {f.options ? (
          <select value={val} onChange={(e) => update(f, e.target.value)} aria-label={f.label}>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ) : (
          <span className="calc-number" data-error={!!check([f], values)}>
            <input
              type="number"
              aria-label={f.label}
              step={f.integer ? 1 : "any"}
              min={show(f.min!)}
              max={show(f.max!)}
              value={val === "" || unit === f.unit ? val : show(+val)}
              placeholder={f.optional ? "Optional" : "Enter value"}
              aria-invalid={!!check([f], values)}
              onChange={(e) => update(f, base(e.target.value))}
            />
            {unit && <span>{unit}</span>}
          </span>
        )}
      </label>
    )
  }
  return (
    <>
      {(preview || invalid) && (
        <div className="calc-transfer panel">
          <ArrowDownToLine size={20} />
          <p>
            {invalid
              ? "This transfer was invalid. Your saved inputs are unchanged."
              : "Previewing copied values. Your previous inputs are still saved." +
                (entry.slug === "circuits"
                  ? " Shift A is day and Shift B is night. Confirm which devices can run together."
                  : " Check the pipe type and expected low.")}
          </p>
          {preview && (
            <button
              className="primary"
              onClick={() => {
                setDraft(preview)
                leavePreview()
              }}
            >
              Keep these inputs
            </button>
          )}
          <button className="text-action" onClick={leavePreview}>
            {preview ? "Restore previous" : "Dismiss"}
          </button>
        </div>
      )}
      <button
        className="calc-jump"
        style={{ width: "100%" }}
        onClick={() => document.querySelector(".calc-readout")?.scrollIntoView()}
      >
        <span>View result ↓</span>
        <b>{result?.value ?? "Check inputs"}</b>
      </button>
      <div className="calc-work">
        <div className="panel calc-inputs">
          <div className="between">
            <h2>
              <SlidersHorizontal />
              Inputs
            </h2>
            <div>
              {failed
                ? "Storage unavailable"
                : preview
                  ? "Preview"
                  : Object.keys(draft).length
                    ? "Saved locally"
                    : "Example inputs"}
              <button
                className="text-action"
                onClick={() => {
                  setDraft({})
                  leavePreview()
                }}
                disabled={!!preview}
              >
                <RotateCcw size={14} />
                Reset
              </button>
            </div>
          </div>
          {fields.some((f) => f.unit === "K") && (
            <div className="calc-units">
              Input units
              <Segments
                label="Temperature input unit"
                options={["K", "°C"]}
                value={tempUnit}
                onChange={(tempUnit) => setInputs({ ...data, tempUnit })}
              />
              <Segments
                label="Pressure input unit"
                options={["kPa", "MPa"]}
                value={pressureUnit}
                onChange={(pressureUnit) => setInputs({ ...data, pressureUnit })}
              />
            </div>
          )}
          {sections.map((s) => {
            const parts = s.fields.filter((f) => f.unit === "parts")
            const total = parts.reduce((n, f) => n + +values[f.key], 0)
            const chosen = parts.filter((f) => +values[f.key] > 0)
            return (
              <section key={s.title}>
                <h3>{s.title}</h3>
                <div className="calc-fields">
                  {s.fields.filter((f) => f.unit !== "parts").map(input)}
                </div>
                {parts.length > 0 && (
                  <details className="calc-mix">
                    <summary>
                      <FlaskConical size={16} />
                      Edit gas amounts
                      <ChevronDown size={15} />
                    </summary>
                    <div className="calc-fields">{parts.map(input)}</div>
                  </details>
                )}
                {chosen.length > 0 && total > 0 && (
                  <div className="calc-composition">
                    {chosen.map((f) => (
                      <span key={f.key}>
                        {f.label} <b>{fmt((+values[f.key] / total) * 100, 3)}%</b>
                      </span>
                    ))}
                  </div>
                )}
                {s.note && <p>{s.note}</p>}
              </section>
            )
          })}
        </div>
        <Readout result={result} error={error} />
      </div>
    </>
  )
}
