import { useId } from "react"
import type { Deck, Skin } from "./planner"

const accents = { A: "#67c7ff", B: "#eaba53", C: "#f98958", D: "#b69aff", E: "#46e6b0" }
export function SectionArt({ deck, skin }: { deck: Deck | "engine" | "nose"; skin: Skin }) {
  const id = useId()
  const hull = "url(#" + id + "h)",
    metal = "url(#" + id + "m)",
    glass = "url(#" + id + "g)"
  const accent = accents[skin]
  const body = typeof deck === "object" ? deck : null
  const a = body?.items
  const port = body?.kind !== "body"
  const fuel = a?.gas || a?.gasMedium || a?.liquid || a?.liquidMedium || a?.liquidLarge
  return (
    <svg className="section-art" aria-hidden="true" viewBox="0 0 130 78">
      <defs>
        <linearGradient id={id + "h"}>
          <stop stopColor="#677383" />
          <stop offset=".12" stopColor="#adbbc6" />
          <stop offset=".34" stopColor="#f3f7f8" />
          <stop offset=".62" stopColor="#ccd3db" />
          <stop offset=".9" stopColor="#778693" />
          <stop offset="1" stopColor="#435463" />
        </linearGradient>
        <linearGradient id={id + "m"}>
          <stop stopColor="#303943" />
          <stop offset=".28" stopColor="#798493" />
          <stop offset=".52" stopColor="#465261" />
          <stop offset=".82" stopColor="#232d39" />
          <stop offset="1" stopColor="#515f70" />
        </linearGradient>
        <linearGradient id={id + "g"} x2="0" y2="1">
          <stop stopColor="#162a44" />
          <stop offset=".6" stopColor="#256079" />
          <stop offset="1" stopColor="#81ebfc" />
        </linearGradient>
      </defs>
      {deck === "nose" ? (
        <>
          <path d="M25 78Q25 33 65 1Q105 33 105 78Z" fill={hull} />
          <path d="M45 78Q45 26 65 1Q54 30 57 78Z" fill="#ffffff3d" />
          <path d="M31 44H99L101 50H29Z" fill={metal} />
          <path d="M36 32H94L97 38H33Z" fill={accent} />
          <path d="M49 16L65 1 81 16Z" fill={metal} />
          <path d="M25 71H105V78H25Z" fill={metal} />
        </>
      ) : deck === "engine" ? (
        <>
          <path d="M26 0 1 48V62L32 45H98L129 62V48L104 0Z" fill={metal} />
          <path d="M42 29H88L82 52 94 77H36L48 52Z" fill={metal} stroke="#151c23" />
          {[42, 47, 52, 57, 62, 67, 72].map((y, i) => (
            <path
              key={y}
              d={"M" + (46 - i) + " " + y + "h" + (38 + i * 2)}
              stroke="#141d28"
              strokeWidth="2"
            />
          ))}
          <path d="M24 0H106L101 30 93 40H37L29 30Z" fill={hull} />
          <path d="M25 9H105L104 16H26Z" fill={accent} />
          <rect x="36" y="24" width="58" height="8" rx="2" fill={metal} />
          <path d="M35 76H95" stroke="#8c9aa5" strokeWidth="3" />
        </>
      ) : (
        <>
          <rect x="25" width="80" height="78" fill={hull} />
          <rect x="24" width="82" height="6" fill={metal} />
          <rect x="24" y="73" width="82" height="5" fill={metal} />
          <path d="M32 6V73M98 6V73M38 6V73M92 6V73" stroke="#18232d" opacity=".25" />
          <path d="M29 9V69M101 9V69" stroke="#2d3a46" strokeDasharray="1 4" strokeWidth="2" />
          <rect x="25" y="63" width="80" height="6" fill={accent} opacity=".82" />
          {port ? (
            <>
              <rect x="37" y="17" rx="10" width="56" height="36" fill={metal} />
              <rect
                x="41"
                y="21"
                rx="8"
                width="48"
                height="28"
                fill={glass}
                stroke="#162633"
                strokeWidth="3"
              />
              <path d="M62 22V48H67V22" fill="#243341" />
              <path d="M48 39 56 26M72 39 80 26" stroke="#ffffff65" strokeWidth="2" />
            </>
          ) : fuel ? (
            <>
              {[39, 58, 77].map((x) => (
                <g key={x}>
                  <rect x={x} y="10" width="15" height="49" rx="7" fill={metal} />
                  <rect x={x} y="18" width="15" height="33" fill={glass} />
                  <path d={"M" + (x + 4) + " 19v31"} stroke="#fff6" strokeWidth="2" />
                </g>
              ))}
              <path d="M36 27H94M36 43H94" stroke="#485460" strokeWidth="4" />
            </>
          ) : a?.bay || a?.cargo || a?.cargoMedium ? (
            <>
              <rect x="39" y="12" width="52" height="45" rx="2" fill={metal} />
              <path
                d="M44 17H86V52H44ZM44 17 86 52M44 52 86 17"
                stroke="#b4bdc4"
                fill="none"
                strokeWidth="3"
              />
              <rect x="57" y="28" width="16" height="13" fill={accent} />
            </>
          ) : (
            <>
              <rect x="41" y="15" width="48" height="39" rx="4" fill={metal} />
              {[22, 27, 32, 37, 42].map((y) => (
                <path key={y} d={"M46 " + y + "h22"} stroke="#1a232d" strokeWidth="3" />
              ))}
              <circle cx="78" cy="24" r="4" fill={accent} />
              <circle cx="78" cy="37" r="4" fill="#182127" />
            </>
          )}
        </>
      )}
    </svg>
  )
}
