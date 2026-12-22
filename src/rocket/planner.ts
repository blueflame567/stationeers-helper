import recipes from "./recipes.json" with { type: "json" }

type Recipe = keyof typeof recipes
type Part = { name: string; recipe: Recipe; kits: number; group: string }
const part = (name: string, recipe: Recipe, group: string, kits = 1): Part => ({
  name,
  recipe,
  group,
  kits,
})
export const equipment = {
  avionics: part("Avionics", "ItemKitRocketAvionics", "Control"),
  downlink: part("Logic downlink", "ItemKitRocketDatalink", "Control"),
  battery: part("Auxiliary battery", "ItemKitRocketBattery", "Control"),
  circuit: part("IC housing", "ItemKitRocketCircuitHousing", "Control"),
  transformer: part("Small transformer", "ItemKitRocketTransformerSmall", "Control"),
  tracker: part("Celestial tracker", "ItemKitRocketCelestialTracker", "Control"),
  gas: part("Small gas tank", "ItemKitRocketGasFuelTank", "Fuel"),
  gasMedium: part("Medium gas tank", "ItemKitRocketGasFuelTank", "Fuel", 5),
  liquid: part("Small liquid tank", "ItemKitRocketLiquidFuelTank", "Fuel"),
  liquidMedium: part("Medium liquid tank", "ItemKitRocketLiquidFuelTank", "Fuel", 5),
  liquidLarge: part("Large liquid tank", "ItemKitRocketLiquidFuelTank", "Fuel", 10),
  powerSocket: part("Power socket", "ItemKitElectricUmbilical", "Umbilicals"),
  gasSocket: part("Gas socket", "ItemKitGasUmbilical", "Umbilicals"),
  liquidSocket: part("Liquid socket", "ItemKitLiquidUmbilical", "Umbilicals"),
  chuteSocket: part("Chute socket", "ItemKitChuteUmbilical", "Umbilicals"),
  bay: part("Payload Bay Large", "ItemKitRocketLargePayloadBay", "Payload"),
  mount: part("Orbital Launch Mount Payload", "ItemKitOrbitalLaunchMountPayload", "Payload"),
  container: part("Payload Delivery Container", "ItemKitPayloadDeliveryContainer", "Payload"),
  scanner: part("Rocket scanner", "ItemKitRocketScanner", "Survey"),
  scanHead: part("Scanning head", "ItemRocketScanningHead", "Survey"),
  deepHead: part("Deep scanning head", "ItemRocketDeepScanningHead", "Survey"),
  cargo: part("Small cargo storage", "ItemKitRocketCargoStorage", "Mining"),
  cargoMedium: part("Medium cargo storage", "ItemKitRocketCargoStorage", "Mining", 2),
  miner: part("Rocket miner", "ItemKitRocketMiner", "Mining"),
  drill: part("Basic drill head", "ItemRocketMiningDrillHead", "Mining"),
  ice: part("Ice drill head", "ItemRocketMiningDrillHeadIce", "Mining"),
  mineral: part("Mineral drill head", "ItemRocketMiningDrillHeadMineral", "Mining"),
  atmosphere: part("Rocket atmospherics", "ItemKitRocketAtmospherics", "Mining"),
  chair: part("Crew Module Chair", "ItemKitCrewModuleChair", "Cabin"),
  screen: part("Crew Module Screen", "ItemKitCrewModuleScreen", "Cabin"),
  electronics: part("Crew electronics", "ItemKitCrewModuleElectronics", "Cabin"),
}
export const engines = {
  pumpedGas: {
    name: "Pumped gas",
    recipe: "ItemKitGovernedGasRocketEngine",
    fuel: "gas",
    feeds: 1,
    tip: "Feed a premixed gas supply with two parts methane to one part oxygen.",
  },
  fedGas: {
    name: "Pressure-fed gas",
    recipe: "ItemKitPressureFedGasEngine",
    fuel: "gas",
    feeds: 2,
    tip: "Run separate gas lines. Tune the inlet pressures for a 2:1 methane to oxygen mix.",
  },
  pumpedLiquid: {
    name: "Pumped liquid",
    recipe: "ItemKitPumpedLiquidEngine",
    fuel: "liquid",
    feeds: 2,
    tip: "Use separate liquid methane and oxygen lines. Adjust the engine setting to control mixing.",
  },
  fedLiquid: {
    name: "Pressure-fed liquid",
    recipe: "ItemKitPressureFedLiquidEngine",
    fuel: "liquid",
    feeds: 1,
    tip: "Maintain gas pressure in the liquid feed. The other connector is an optional heat exchanger.",
  },
} as const satisfies Record<
  string,
  { name: string; recipe: Recipe; fuel: string; feeds: number; tip: string }
>
export type Engine = keyof typeof engines
export const skins = ["A", "B", "C", "D", "E"] as const
export type Skin = (typeof skins)[number]
export type Item = keyof typeof equipment
export type Loadout = Partial<Record<Item, number>>
export const kinds = { body: "Fuselage", crewA: "Crew module A", crewC: "Crew module C" }
export type Kind = keyof typeof kinds
export type Deck = { kind: Kind; items: Loadout }
export type Plan = { engine: Engine; skin: Skin; crew: number; pad: boolean; decks: Deck[] }
export const items = Object.keys(equipment) as Item[]
export const missions = {
  shuttle: {
    name: "Crew shuttle",
    hint: "Fly between two established launch mounts. Seat every passenger before takeoff.",
  },
  orbit: {
    name: "Orbital deployment",
    hint: "Send this rocket uncrewed. Deploy the launch mount payload in Low Orbit before sending a crew.",
  },
  survey: {
    name: "Survey rocket",
    hint: "Fit a scanning head and chart new locations from the space map.",
  },
  mining: {
    name: "Mining rocket",
    hint: "Connect the miner to storage and a chute socket. Match the drill head to your target.",
  },
  custom: {
    name: "Custom build",
    hint: "Build from the engine mount upward. Leave room for power, plumbing and service access.",
  },
}
export type Mission = keyof typeof missions
export function example(mission: Mission): Plan {
  const decks: Deck[] = [
    { kind: "body", items: { gasMedium: 1, gasSocket: 1 } },
    { kind: "body", items: { avionics: 1, battery: 1, downlink: 1, powerSocket: 1 } },
  ]
  if (mission === "shuttle") decks.push({ kind: "crewA", items: { chair: 1, screen: 1 } })
  if (mission === "orbit") decks.push({ kind: "body", items: { bay: 1, mount: 1 } })
  if (mission === "survey") decks.push({ kind: "body", items: { scanner: 1, scanHead: 1 } })
  if (mission === "mining")
    decks.push(
      { kind: "body", items: { miner: 1, drill: 1 } },
      { kind: "body", items: { cargo: 1, chuteSocket: 1 } },
    )
  return { engine: "pumpedGas", skin: "E", crew: mission === "shuttle" ? 1 : 0, pad: false, decks }
}
export function isPlan(input: unknown): input is Plan {
  const p = input as Plan
  return (
    !!p &&
    Object.hasOwn(engines, p.engine) &&
    skins.includes(p.skin) &&
    typeof p.pad === "boolean" &&
    Number.isInteger(p.crew) &&
    p.crew >= 0 &&
    p.crew <= 99 &&
    Array.isArray(p.decks) &&
    p.decks.every(
      (d) =>
        d &&
        Object.hasOwn(kinds, d.kind) &&
        d.items &&
        Object.entries(d.items).every(
          ([id, count]) =>
            Object.hasOwn(equipment, id) &&
            typeof count === "number" &&
            Number.isInteger(count) &&
            count >= 0 &&
            count <= 99,
        ),
    )
  )
}
export function deckName(deck: Deck) {
  if (deck.kind !== "body") return kinds[deck.kind]
  const a = deck.items
  if (a.bay) return "Payload bay"
  if (a.miner) return "Mining"
  if (a.scanner) return "Survey"
  if (a.cargo || a.cargoMedium) return "Cargo"
  if (a.avionics) return "Avionics"
  if (a.gas || a.gasMedium || a.liquid || a.liquidMedium || a.liquidLarge) return "Fuel storage"
  return "Fuselage"
}
export function moveDeck(plan: Plan, index: number, to: number): Plan {
  const decks = [...plan.decks]
  if (!decks[index] || !decks[to]) return plan
  decks.splice(to, 0, ...decks.splice(index, 1))
  return { ...plan, decks }
}
export function analyze(p: Plan, mission: Mission) {
  const quantities = new Map<Recipe, number>()
  const add = (key: Recipe, n = 1) => {
    if (n > 0) quantities.set(key, (quantities.get(key) ?? 0) + n)
  }
  const engine = engines[p.engine]
  const count = (id: Item) => p.decks.reduce((sum, d) => sum + (d.items[id] ?? 0), 0)
  const cabins = p.decks.filter((d) => d.kind !== "body").length
  const hullMass = 100 + 250 * (p.decks.length - cabins) + 1200 * cabins
  add("ItemKitFuselage", 2 + p.decks.length - cabins)
  add("ItemKitCrewModule", cabins)
  add(engine.recipe)
  for (const id of items) add(equipment[id].recipe, count(id) * equipment[id].kits)
  if (p.pad) {
    add("ItemKitLaunchMount")
    add("ItemKitRocketDatalink", count("downlink") ? 1 : 0)
    for (const socket of ["gasSocket", "powerSocket", "liquidSocket", "chuteSocket"] as const)
      add(equipment[socket].recipe, count(socket))
  }
  const materials: Record<string, number> = {}
  let kitCount = 0
  const list = Array.from(quantities, ([key, n]) => {
    kitCount += n
    for (const [name, grams] of Object.entries(recipes[key]))
      materials[name] = (materials[name] ?? 0) + grams * n
    const clean = key.replace(/^Item(Kit)?/, "").replace(/([a-z])([A-Z])/g, "$1 $2")
    const name =
      key === "ItemKitGovernedGasRocketEngine"
        ? "Pumped Gas Rocket Engine"
        : key === "ItemKitElectricUmbilical"
          ? "Power Umbilical"
          : clean
    return { key, name, n }
  })
  const warnings: string[] = []
  if (!count("avionics")) warnings.push("Install rocket avionics for flight control.")
  if (!count("battery")) warnings.push("Add an auxiliary battery for onboard power.")
  if (!count("downlink"))
    warnings.push("Add a logic downlink to control the rocket from a ground computer.")
  const tanks =
    engine.fuel === "gas"
      ? count("gas") + count("gasMedium")
      : count("liquid") + count("liquidMedium") + count("liquidLarge")
  if (tanks < engine.feeds)
    warnings.push(
      "Plan for " +
        engine.feeds +
        " " +
        engine.fuel +
        " tank" +
        (engine.feeds > 1 ? "s" : "") +
        " for the selected feed arrangement.",
    )
  if (!count(engine.fuel === "gas" ? "gasSocket" : "liquidSocket"))
    warnings.push("Add a " + engine.fuel + " socket for refueling from the tower.")
  if (!count("powerSocket")) warnings.push("Add a power socket for charging at the launch tower.")
  if (p.crew > 0 && !cabins) warnings.push("Add a crew module for passengers.")
  if (p.crew > count("chair")) warnings.push("Install one Crew Module Chair per passenger.")
  if (mission === "shuttle" && !p.crew) warnings.push("Set a passenger count for a crewed flight.")
  if (mission === "orbit" && !count("mount")) warnings.push("Add an Orbital Launch Mount Payload.")
  if (count("mount") && p.crew)
    warnings.push(
      "Deploy the mount without passengers. Occupied chairs restrict travel to existing launch mounts.",
    )
  if (p.decks.some((d) => (d.items.mount ?? 0) + (d.items.container ?? 0) > (d.items.bay ?? 0)))
    warnings.push(
      "Add one Payload Bay Large in the same section for each mount payload or delivery container.",
    )
  if (mission === "survey" && !count("scanner"))
    warnings.push("Add a rocket scanner for survey missions.")
  if (count("scanner") > count("scanHead") + count("deepHead"))
    warnings.push("Fit a scanning head to each scanner.")
  if (mission === "mining" && !count("miner")) warnings.push("Add a rocket miner.")
  if (count("miner") > count("drill") + count("ice") + count("mineral"))
    warnings.push("Fit a drill head to each miner.")
  if (count("miner") && (!count("chuteSocket") || !(count("cargo") + count("cargoMedium"))))
    warnings.push("Add cargo storage and a chute socket for mined material.")
  return { warnings, list, materials, kitCount, hullMass, engine }
}
