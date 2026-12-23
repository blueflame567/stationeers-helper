import { useState } from "react"
import { ArrowUpRight, Search, X } from "lucide-react"
import { catalog, href, search } from "./catalog"
import "./calculators.css"
export default function Hub() {
  const [query, setQuery] = useState("")
  const [group, setGroup] = useState("All")
  const matches = search(query, group)
  const reset = () => {
    setQuery("")
    setGroup("All")
  }
  return (
    <section className="calc-hub">
      <div className="calc-find">
        <Search size={21} />
        <input
          type="search"
          aria-label="Search calculators"
          placeholder="Search by tool or symptom, e.g. pipes burst at night"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button aria-label="Clear search" onClick={() => setQuery("")}>
            <X size={18} />
          </button>
        )}
      </div>
      <div className="calc-toolbar">
        <div className="calc-filters" role="group" aria-label="Filter calculators">
          {["All", ...new Set(catalog.map((e) => e.group))].map((g) => (
            <button key={g} aria-pressed={group === g} onClick={() => setGroup(g)}>
              {g}
            </button>
          ))}
        </div>
        <span role="status">
          {matches.length} {matches.length === 1 ? "tool" : "tools"}
        </span>
      </div>
      <div className="calc-grid">
        {matches.map(({ slug, title, icon: Icon, description, group }) => (
          <a key={slug} href={href(slug)} className="panel calc-card" data-group={group}>
            <div>
              <div className="calc-badge">
                <Icon size={22} />
              </div>
              <span>{group}</span>
              <ArrowUpRight size={18} />
            </div>
            <h2>{title}</h2>
            <p>{description}</p>
          </a>
        ))}
      </div>
      {!matches.length && (
        <div className="panel calc-empty">
          <Search />
          <h2>No matching calculators</h2>
          <p>Try a shorter search like “battery” or “smelt”.</p>
          <button className="primary" onClick={reset}>
            Show all tools
          </button>
        </div>
      )}
    </section>
  )
}
