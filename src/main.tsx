import { createRoot } from "react-dom/client"
import { lazy, Suspense, useRef, useState } from "react"
import OrbitKitten from "./OrbitKitten"
import {
  ChartSpline,
  Map as MapIcon,
  Calculator,
  Rocket,
  Cpu,
  Github,
  CircleHelp,
  Database,
  X,
  ExternalLink,
} from "lucide-react"
import "@fontsource-variable/inter/index.css"
import "@fontsource-variable/jetbrains-mono/index.css"
import "./style.css"
import PhasePage from "./phase/PhasePage"
import GasPage from "./gas/GasPage"
import { gameBuild } from "./physics/substances"

declare const __ROCKET_PLANNER__: boolean

const repository = "https://github.com/blueflame567/stationeers-helper"
const MapPage = lazy(() => import("./map/MapPage"))

function SimulatorPage() {
  return (
    <section className="simulator">
      <iframe title="IC10 code simulator" src={"/simulator/" + location.hash} allow="clipboard-write" />
    </section>
  )
}
const pages = [
  {
    href: "/",
    title: "Phase Diagram",
    Icon: ChartSpline,
    Page: PhasePage,
    description: "Explore how temperature and pressure affect the state of each substance.",
  },
  {
    href: "/gas",
    title: "Gas Calculator",
    Icon: Calculator,
    Page: GasPage,
    description: "Solve the ideal gas law and check the composition of a gas mixture.",
  },
  ...(__ROCKET_PLANNER__
    ? [
        {
          href: "/rockets",
          title: "Rocket Planner",
          Icon: Rocket,
          Page: lazy(() => import("./rocket/RocketPage")),
          description: "Assemble a rocket, check its configuration and total the kits for your build.",
        },
      ]
    : []),
  {
    href: "/map",
    title: "Planet Map",
    Icon: MapIcon,
    Page: MapPage,
    description:
      "Explore six worlds. Hover for local details or pin a region to inspect its mining zones.",
  },
  { href: "/ic10", title: "IC10 Simulator", Icon: Cpu, Page: SimulatorPage, description: "" },
]
const path = location.pathname.replace(/\/$/, "")
if (!__ROCKET_PLANNER__ && path === "/rockets") history.replaceState(null, "", "/")
const current = pages.find((p) => p.href === path) ?? pages[0]
document.title = current.title + " · Stationeers Helper"

function App() {
  const info = useRef<HTMLDialogElement>(null)
  const [taps, setTaps] = useState(0)
  const { Page } = current
  return (
    <>
      <header className="top">
        <div className="wrap top-inner">
          <a className="brand" href="/">
            <img src="/mark.svg" alt="" width="36" height="36" />
            <span>
              Stationeers <b>Helper</b>
            </span>
          </a>
          <nav>
            {pages.map(({ href, title, Icon }) => (
              <a key={href} href={href} aria-current={href === current.href ? "page" : undefined}>
                <Icon size={18} />
                {title}
              </a>
            ))}
          </nav>
          <div className="nav-actions">
            <button
              className="icon"
              title="About and sources"
              aria-label="About and sources"
              onClick={() => info.current?.showModal()}
            >
              <CircleHelp />
            </button>
            <a
              className="icon"
              href={repository}
              target="_blank"
              rel="noreferrer"
              title="GitHub repository"
              aria-label="GitHub repository"
            >
              <Github />
            </a>
          </div>
        </div>
      </header>
      <main className={current.href === "/ic10" ? "full-frame" : "wrap"}>
        {current.description && (
          <div className="heading">
            <div>
              <h1>{current.title}</h1>
              <p>{current.description}</p>
            </div>
            <button className="version" onClick={() => info.current?.showModal()}>
              <Database size={15} />
              Game data <span>v{gameBuild}</span>
            </button>
          </div>
        )}
        <Suspense fallback={<p role="status">Loading {current.title}…</p>}>
          <Page />
        </Suspense>
      </main>
      <dialog
        ref={info}
        onClose={() => setTaps(0)}
        onClick={(e) => {
          if (e.target === info.current) info.current?.close()
        }}
      >
        <div className="dialog-content">
          <div className="between">
            <h2>Game data & sources</h2>
            <button className="icon" aria-label="Close" onClick={() => info.current?.close()}>
              <X />
            </button>
          </div>
          <p>
            Stationeers Helper is an independent companion for the Low Orbit update, build{" "}
            <button className="build-number" onClick={() => setTaps((n) => (n + 1) % 6)}>
              {gameBuild}
            </button>
            .
          </p>
          {taps === 5 && <OrbitKitten />}
          <p>
            The phase curves use the game’s evaporation coefficients, pressure limits and freezing
            points. The probe shows the regions in Stationpedia. Actual phase changes exchange heat over
            time.
          </p>
          {__ROCKET_PLANNER__ && (
            <p>
              Rocket kit costs come from the Rocket Manufactory recipes. Check clearances, plumbing,
              pressure and power in game before launch.
            </p>
          )}
          <a
            href="https://steamcommunity.com/app/544550/announcements/"
            target="_blank"
            rel="noreferrer"
          >
            Stationeers release notes <ExternalLink size={15} />
          </a>
          <a href={repository + "/blob/main/docs/game-data.md"} target="_blank" rel="noreferrer">
            Formulas and data notes <ExternalLink size={15} />
          </a>
          <a
            href="https://github.com/Stationeers-ic/stationeers-code-simulator"
            target="_blank"
            rel="noreferrer"
          >
            IC10 simulator by Stationeers Ic10 and IcX <ExternalLink size={15} />
          </a>
          <a href="/simulator/LICENSE.txt" target="_blank" rel="noreferrer">
            IC10 license <ExternalLink size={15} />
          </a>
          <a href="/simulator/" target="_blank" rel="noreferrer">
            Open standalone simulator <ExternalLink size={15} />
          </a>
        </div>
      </dialog>
    </>
  )
}
createRoot(document.getElementById("root")!).render(<App />)
