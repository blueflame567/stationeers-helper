import { useEffect, useRef, useState } from "react"
import { ChevronDown, Check } from "lucide-react"
import { substances, type Substance } from "../physics/substances"

export default function CompareSelect({
  selected,
  change,
}: {
  selected: Substance[]
  change: (next: Substance[]) => void
}) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const s = selected[0]
  useEffect(() => {
    if (!open) return
    const dismiss = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation()
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener("pointerdown", dismiss)
    document.addEventListener("focusin", dismiss)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("pointerdown", dismiss)
      document.removeEventListener("focusin", dismiss)
      document.removeEventListener("keydown", close)
    }
  }, [open])
  return (
    <div className="compare-select" ref={box}>
      <button
        ref={button}
        className="substance-select"
        aria-label="Choose substances"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="symbol" style={{ color: s?.color }}>
          {s?.symbol ?? "–"}
        </span>
        <span>{s?.name ?? "Choose gases"}</span>
        {selected.length > 1 && <b>+{selected.length - 1}</b>}
        <ChevronDown size={16} />
      </button>
      {open && (
        <div role="group" aria-label="Compare substances" className="picker">
          <h3>Compare substances</h3>
          <p>Pick a name to show it alone. Tick boxes to compare.</p>
          <div className="pick-actions">
            <button disabled={selected.length === substances.length} onClick={() => change(substances)}>
              Select all
            </button>
            <button disabled={!selected.length} onClick={() => change([])}>
              Select none
            </button>
            <span>
              {selected.length} / {substances.length}
            </span>
          </div>
          <div className="choices">
            {substances.map((a) => (
              <div className="option" key={a.id}>
                <input
                  type="checkbox"
                  aria-label={"Compare " + a.name}
                  checked={selected.includes(a)}
                  onChange={(e) =>
                    change(e.target.checked ? [...selected, a] : selected.filter((b) => b !== a))
                  }
                />
                <button
                  onClick={() => {
                    change([a])
                    setOpen(false)
                    button.current?.focus()
                  }}
                >
                  <span style={{ color: a.color }}>{a.symbol}</span>
                  {a.name}
                  {s === a && <Check size={15} />}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
