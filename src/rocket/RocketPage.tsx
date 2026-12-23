import { useRef, useState } from "react"
import {
  CheckCircle2,
  ChevronUp,
  ChevronDown,
  Download,
  Layers3,
  Plus,
  Minus,
  Trash2,
  ClipboardList,
  AlertTriangle,
  Settings2,
  RotateCcw,
  Save,
  Package,
  Users,
} from "lucide-react"
import { useStored, Segments } from "../shared"
import { fmt } from "../physics/units"
import {
  analyze,
  example,
  moveDeck,
  isPlan,
  deckName,
  equipment,
  items,
  engines,
  skins,
  kinds,
  missions,
  type Deck,
  type Mission,
  type Item,
  type Engine,
  type Skin,
  type Kind,
} from "./planner"
import { SectionArt } from "./SectionArt"
import "./rocket.css"

function Stepper({ label, n, change }: { label: string; n: number; change: (v: number) => void }) {
  return (
    <div className="stepper">
      <button aria-label={"Decrease " + label} disabled={n <= 0} onClick={() => change(n - 1)}>
        <Minus size={14} />
      </button>
      <output>{n}</output>
      <button aria-label={"Increase " + label} disabled={n >= 99} onClick={() => change(n + 1)}>
        <Plus size={14} />
      </button>
    </div>
  )
}
function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }))
  const a = document.createElement("a")
  a.href = url
  a.download = name + ".txt"
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
function loadoutText(deck: Deck) {
  return items
    .filter((id) => deck.items[id])
    .map((id) => equipment[id].name + " × " + deck.items[id])
    .join(", ")
}

function Assembly({ mission, onMission }: { mission: Mission; onMission: (m: Mission) => void }) {
  const [plan, save, failed] = useStored("rocket:1:" + mission, example(mission), isPlan)
  const key = "rocket:view:1:" + mission
  const [index, setIndex] = useStored(
    key + ":section",
    plan.decks.length - 1,
    (v): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < plan.decks.length,
  )
  const [tab, setTab] = useStored<string>(
    key + ":tab",
    "Equipment",
    (v): v is string => v === "Equipment" || v === "Build list",
  )
  const [kind, setKind] = useStored<Kind>(
    key + ":kind",
    "body",
    (v): v is Kind => typeof v === "string" && Object.hasOwn(kinds, v),
  )
  const [confirmAction, setConfirm] = useState<"delete" | "reset" | null>(null)
  const confirm = useRef<HTMLDialogElement>(null)
  const { warnings, list, kitCount, materials, hullMass, engine } = analyze(plan, mission)
  const deck = plan.decks[index]
  const equipmentIds = items.filter(
    (id) => deck && (equipment[id].group === "Cabin") === (deck.kind !== "body"),
  )
  const sections = plan.decks.map((d, i) => ({ d, i })).reverse()
  function select(i: number) {
    setIndex(i)
    setTab("Equipment")
  }
  function add() {
    const next: Deck = { kind, items: kind === "body" ? {} : { chair: 1 } }
    save({ ...plan, decks: [...plan.decks, next] })
    select(plan.decks.length)
  }
  function change(id: Item, n: number) {
    save({
      ...plan,
      decks: plan.decks.map((d, i) => (i === index ? { ...d, items: { ...d.items, [id]: n } } : d)),
    })
  }
  function move(i: number, delta: number) {
    save(moveDeck(plan, i, i + delta))
    select(i + delta)
  }
  function ask(action: "delete" | "reset") {
    setConfirm(action)
    confirm.current?.showModal()
  }
  function apply() {
    if (confirmAction === "delete") {
      const decks = plan.decks.filter((_, i) => i !== index)
      save({ ...plan, decks })
      select(Math.min(index, decks.length - 1))
    } else {
      const fresh = example(mission)
      save(fresh)
      select(fresh.decks.length - 1)
    }
    confirm.current?.close()
  }
  function exportList() {
    const text = [
      missions[mission].name + " · Stationeers Helper",
      missions[mission].hint,
      "Passengers " + plan.crew,
      "Hull mass " + hullMass + " kg (excludes internals and fuel)",
      "",
      "Assembly from base to tip",
      "Engine mount " + plan.skin + " · " + engine.name,
      engine.tip,
      ...plan.decks.map((d, i) => i + 1 + ". " + deckName(d) + " · " + loadoutText(d)),
      "Fairing " + plan.skin,
      "",
      "Rocket Manufactory print list",
      ...list.map(({ n, name }) => n + " × " + name),
      "",
      "Printing materials",
      ...Object.entries(materials).map(([name, n]) => n + " g " + name),
      "",
      "Checks",
      ...warnings,
      checklist,
      exclusions,
    ]
    download("stationeers-" + mission, text.join("\n"))
  }
  return (
    <>
      <section className="panel mission-bar between">
        <div className="mission-choice">
          <label htmlFor="mission">Mission</label>
          <select id="mission" value={mission} onChange={(e) => onMission(e.target.value as Mission)}>
            {Object.entries(missions).map(([m, a]) => (
              <option key={m} value={m}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div className="passengers">
          <Users size={17} />
          Passengers{" "}
          <Stepper label="passengers" n={plan.crew} change={(v) => save({ ...plan, crew: v })} />
        </div>
        <div className="mission-actions">
          <span>
            <Save size={14} />
            {failed ? "Save unavailable" : "Saved locally"}
          </span>
          <button
            className="icon outlined"
            title="Reset this build"
            aria-label="Reset this build"
            onClick={() => ask("reset")}
          >
            <RotateCcw />
          </button>
          <button className="primary" onClick={exportList}>
            <Download size={16} />
            Export plan
          </button>
        </div>
      </section>
      <div className="rocket-layout">
        <section className="panel stack">
          <div className="between">
            <h2>
              <Layers3 />
              Rocket stack
            </h2>
            <div className="style-choice">
              Type{" "}
              <Segments<Skin>
                value={plan.skin}
                options={skins}
                label="Fuselage style"
                onChange={(skin) => save({ ...plan, skin })}
              />
            </div>
          </div>
          <div className="blueprint">
            <div className="stage fixed-stage">
              <SectionArt deck="nose" skin={plan.skin} />
              <span>Fairing · Type {plan.skin}</span>
            </div>
            {sections.map(({ d, i }) => (
              <div key={i} className={"stage" + (i === index ? " chosen" : "")}>
                <button
                  className="stage-select"
                  aria-pressed={i === index}
                  aria-label={"Section " + (i + 1) + " " + deckName(d)}
                  onClick={() => select(i)}
                >
                  <SectionArt deck={d} skin={plan.skin} />
                  <span className="stage-name">
                    <em>SECTION {String(i + 1).padStart(2, "0")}</em>
                    <strong>{deckName(d)}</strong>
                    <small>{loadoutText(d) || "No equipment"}</small>
                  </span>
                </button>
                <div className="move">
                  <button
                    aria-label={"Move section " + (i + 1) + " up"}
                    disabled={i === plan.decks.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ChevronUp size={17} />
                  </button>
                  <button
                    aria-label={"Move section " + (i + 1) + " down"}
                    disabled={!i}
                    onClick={() => move(i, -1)}
                  >
                    <ChevronDown size={17} />
                  </button>
                </div>
              </div>
            ))}
            <div className="stage fixed-stage">
              <SectionArt deck="engine" skin={plan.skin} />
              <div>
                <span>Engine mount · Type {plan.skin}</span>
                <select
                  aria-label="Engine"
                  value={plan.engine}
                  onChange={(e) => save({ ...plan, engine: e.target.value as Engine })}
                >
                  {Object.entries(engines).map(([id, a]) => (
                    <option key={id} value={id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="add-section">
            <select
              value={kind}
              aria-label="New section type"
              onChange={(e) => setKind(e.target.value as Kind)}
            >
              {Object.entries(kinds).map(([key, name]) => (
                <option value={key} key={key}>
                  {name}
                </option>
              ))}
            </select>
            <button className="outlined" onClick={add}>
              <Plus size={16} />
              Add section
            </button>
          </div>
          <div className="hull-note between">
            <span>
              Hull mass <small>excludes equipment and fuel</small>
            </span>
            <strong>{fmt(hullMass)} kg</strong>
          </div>
        </section>
        <div className="rocket-info">
          <section className="panel inspector">
            <div className="rocket-tabs">
              {["Equipment", "Build list"].map((name, i) => (
                <button key={name} aria-pressed={name === tab} onClick={() => setTab(name)}>
                  {i ? <ClipboardList size={17} /> : <Settings2 size={17} />} {name}{" "}
                  {i === 1 && <b>{kitCount}</b>}
                </button>
              ))}
            </div>
            {tab === "Equipment" ? (
              deck ? (
                <div className="inspector-content">
                  <div className="between">
                    <h2>
                      {index + 1}. {deckName(deck)}
                    </h2>
                    <button className="text-action remove" onClick={() => ask("delete")}>
                      <Trash2 size={15} />
                      Remove section
                    </button>
                  </div>
                  <p>
                    {deck.kind === "body"
                      ? "Choose the equipment to fit inside this fuselage."
                      : "Place one chair for each passenger. Control the rocket from a screen or press V while seated."}
                  </p>
                  <div className="fitted">
                    {equipmentIds
                      .filter((id) => deck.items[id])
                      .map((id) => (
                        <div className="between" key={id}>
                          <span>{equipment[id].name}</span>
                          <Stepper
                            label={equipment[id].name}
                            n={deck.items[id] ?? 0}
                            change={(n) => change(id, n)}
                          />
                        </div>
                      ))}
                  </div>
                  <select
                    className="equipment-select"
                    value=""
                    aria-label="Add equipment"
                    onChange={(e) => {
                      const id = e.target.value as Item
                      change(id, (deck.items[id] ?? 0) + 1)
                    }}
                  >
                    <option disabled value="">
                      + Add equipment
                    </option>
                    {Array.from(new Set(equipmentIds.map((id) => equipment[id].group))).map((group) => (
                      <optgroup label={group} key={group}>
                        {equipmentIds
                          .filter((id) => equipment[id].group === group)
                          .map((id) => (
                            <option disabled={deck.items[id] === 99} key={id} value={id}>
                              {equipment[id].name}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              ) : (
                <p className="inspector-content">Add a section to start fitting equipment.</p>
              )
            ) : (
              <div className="inspector-content">
                <h2>
                  <Package />
                  Rocket Manufactory
                </h2>
                <label className="pad-check">
                  <input
                    type="checkbox"
                    checked={plan.pad}
                    onChange={(e) => save({ ...plan, pad: e.target.checked })}
                  />
                  Include ground mount, uplink and matching umbilicals
                </label>
                <div className="print-list">
                  {list.map(({ name, n, key }) => (
                    <div key={key} className="between">
                      <span>{name}</span>
                      <b>× {n}</b>
                    </div>
                  ))}
                </div>
                <h3>Printing materials</h3>
                <div className="materials">
                  {Object.entries(materials).map(([name, n]) => (
                    <div className="between" key={name}>
                      {name}
                      <strong>{n} g</strong>
                    </div>
                  ))}
                </div>
                <p>{exclusions}</p>
              </div>
            )}
          </section>
          <section className="panel checks">
            <h2>
              {warnings.length ? <AlertTriangle className="amber" /> : <CheckCircle2 />}Build checks{" "}
              {warnings.length > 0 && <span>({warnings.length})</span>}
            </h2>
            {warnings.length > 0 && (
              <ul>
                {warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
            <p>{missions[mission].hint}</p>
            <p>
              <strong>{engine.name} engine. </strong>
              {engine.tip}
            </p>
            <p>{checklist}</p>
          </section>
        </div>
      </div>
      <dialog ref={confirm}>
        <div className="dialog-content">
          <h2>{confirmAction === "delete" ? "Remove this section?" : "Reset this mission?"}</h2>
          <p>
            {confirmAction === "delete"
              ? "This also removes the equipment inside it."
              : "The default build replaces this mission’s locally saved plan."}
          </p>
          <div className="between">
            <button className="outlined" onClick={() => confirm.current?.close()}>
              Cancel
            </button>
            <button className="primary" onClick={apply}>
              {confirmAction === "delete" ? "Remove" : "Reset"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  )
}
const exclusions =
  "Totals cover printed items only. Add tower sections, assembly materials, piping, wiring and consumables separately."
const checklist =
  "Check clearances and routing in game. Keep all sections aligned, retract umbilicals and test thrust with no destination selected."

export default function RocketPage() {
  const [mission, setMission] = useStored<Mission>(
    "mission",
    "shuttle",
    (v): v is Mission => typeof v === "string" && Object.hasOwn(missions, v),
  )
  return <Assembly key={mission} mission={mission} onMission={setMission} />
}
