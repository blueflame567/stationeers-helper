import {
  BatteryCharging,
  Flame,
  FlaskConical,
  Combine,
  Pickaxe,
  ScanLine,
  Sprout,
  Cable,
  Wind,
} from "lucide-react"
export const catalog = [
  {
    slug: "room",
    title: "Room Pressure",
    group: "Atmospherics",
    icon: ScanLine,
    description: "Size a room fill, count ice units and estimate time to pressure.",
    terms:
      "gas room fill base pressurize pressurise air atmosphere vent stalled slow moles oxite nitrice oxygen tank won't pressurize",
  },
  {
    slug: "pipes",
    title: "Pipe Safety",
    group: "Atmospherics",
    icon: Wind,
    description: "Find the first gas to freeze or condense as a line cools.",
    terms:
      "gas liquid in pipe burst bursting break broken explode exploding blow up night cold overnight freezes freezing frozen condensation water ice co2 carbon dioxide nitrogen",
  },
  {
    slug: "mixer",
    title: "Gas Mixer",
    group: "Atmospherics",
    icon: Combine,
    description: "Correct the mixer setting for unequal inlet temperatures.",
    terms:
      "gas mixing mix ratio wrong concentration output percent oxygen nitrogen fuel input dial blend",
  },
  {
    slug: "gas",
    title: "Gas Calculator",
    group: "Atmospherics",
    icon: FlaskConical,
    description: "Solve the ideal gas law and check the composition of a gas mixture.",
    terms: "volume pressure gas mixture pv nrt partial moles temperature energy tank canister",
  },
  {
    slug: "power",
    title: "Power & Batteries",
    group: "Electrical",
    icon: BatteryCharging,
    description: "Size a battery bank and check if solar can recharge it by nightfall.",
    terms:
      "no power battery batteries die dies dying dead flat drains draining overnight night dark blackout solar panels storage generation lights out",
  },
  {
    slug: "circuits",
    title: "Circuit Load",
    group: "Electrical",
    icon: Cable,
    description: "Check peak demand against cable and transformer limits.",
    terms:
      "no power circuit electrical cable burn burning burnt overload overloaded fuse trip flicker flickering wire wiring lights exploding transformer",
  },
  {
    slug: "alloys",
    title: "Furnace & Alloys",
    group: "Production",
    icon: Flame,
    description: "Plan whole batches and diagnose a failed smelt.",
    terms:
      "furnace steel smelt smelting recipe alloy ingot pressure temperature advanced invar solder constantan electrum inconel astroloy stellite hastelloy waspaloy",
  },
  {
    slug: "mining",
    title: "Deep Mining",
    group: "Production",
    icon: Pickaxe,
    description: "Balance dirty ore production with centrifuge capacity.",
    terms: "miners mining miner ore backlog centrifuge slow blocked processing throughput chute",
  },
  {
    slug: "lights",
    title: "Grow Lights",
    group: "Agriculture",
    icon: Sprout,
    description: "Find a shared lighting schedule and diagnose crop stress.",
    terms:
      "plants dying die potato hydroponics agriculture grow light timer illumination stress crops wilt dark darkness farm greenhouse mushrooms sunlight",
  },
]
export type Entry = (typeof catalog)[number]
export const href = (slug: string) => (slug === "gas" ? "/gas" : "/calculators/" + slug)
function words(text: string) {
  return (
    text
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter(
        (w) =>
          ![
            "my",
            "how",
            "at",
            "the",
            "why",
            "and",
            "is",
            "are",
            "do",
            "a",
            "i",
            "to",
            "keep",
            "won",
            "t",
            "can",
            "on",
            "of",
            "get",
            "in",
          ].includes(w),
      )
      .map((w) => (w.length > 3 ? w.replace(/s$/, "") : w)) ?? []
  )
}
export function search(query: string, group: string) {
  const keys = words(query)
  return catalog
    .filter((e) => group === "All" || e.group === group)
    .map((item) => {
      const tokens = words(item.title + " " + item.terms + " " + item.group)
      const rank = keys.filter((key) => tokens.some((w) => w.startsWith(key))).length
      const exact = item.title.toLowerCase() === query.trim().toLowerCase()
      return { item, score: exact ? 100 : rank }
    })
    .filter(({ score }) => !keys.length || score >= Math.ceil(keys.length * 0.6))
    .sort((a, b) => b.score - a.score)
    .map((r) => r.item)
}
