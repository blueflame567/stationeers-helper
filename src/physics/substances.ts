export const gameBuild = "0.2.6437.27829"
export const armstrong = 6.3
const minFloat = Math.fround(armstrong)

// Chemistry and MoleHelper, Stationeers build 27829. Temperature in K, pressure in kPa.
// Heat capacity in J/(mol K), latent heat in J/mol. Only water types have fixed freezing points.
function substance(
  id: string,
  name: string,
  symbol: string,
  color: string,
  a: number,
  b: number,
  min: number,
  max: number,
  heat: number,
  latent: number,
  fixedFreeze?: number,
  liquidOnly = false,
) {
  return {
    id,
    name,
    symbol,
    color,
    a,
    b,
    min,
    max,
    heat,
    latent,
    liquidOnly,
    freeze: fixedFreeze ?? (min / a) ** (1 / b),
    critical: (max / a) ** (1 / b),
  }
}

export const substances = [
  substance(
    "oxygen",
    "Oxygen",
    "O₂",
    "#68b1ff",
    2.6854996004e-11,
    6.49214937325,
    minFloat,
    6000,
    21.1,
    800,
  ),
  substance(
    "nitrogen",
    "Nitrogen",
    "N₂",
    "#b6bfd3",
    5.5757107833e-7,
    4.40221368946,
    minFloat,
    6000,
    20.6,
    500,
  ),
  substance("co2", "Carbon dioxide", "CO₂", "#a6a9ff", 1.579573e-26, 12.195837931, 517, 6000, 28.2, 600),
  substance(
    "methane",
    "Methane",
    "CH₄",
    "#ff786e",
    5.863496734e-15,
    7.8643601035,
    minFloat,
    6000,
    20.4,
    1000,
  ),
  substance(
    "water",
    "Water",
    "H₂O",
    "#70d3ff",
    3.8782059839e-19,
    7.90030107708,
    minFloat,
    6000,
    72,
    800,
    Math.fround(273.15),
  ),
  substance(
    "pollutant",
    "Pollutant",
    "X",
    "#e08afd",
    2.079033884,
    1.31202194555,
    1800,
    6000,
    24.8,
    2000,
  ),
  substance(
    "nitrous",
    "Nitrous oxide",
    "N₂O",
    "#ffe381",
    0.065353501531,
    1.70297431874,
    800,
    2000,
    37.2,
    4000,
  ),
  substance(
    "hydrogen",
    "Hydrogen",
    "H₂",
    "#f9a0c0",
    3.18041e-5,
    4.4843872973,
    minFloat,
    6000,
    20.4,
    200,
  ),
  substance("hydrazine", "Hydrazine", "N₂H₄", "#fcaa6a", 8e-22, 9.15642808045339, 6.3, 6000, 48.4, 4000),
  substance(
    "silanol",
    "Silanol",
    "SiH₃OH",
    "#67ddc1",
    0.48388429552357676,
    1.4041336082044964,
    516,
    6000,
    101,
    10000,
  ),
  substance(
    "acid",
    "Hydrochloric acid",
    "HCl",
    "#bdde69",
    1e-21,
    9.108844460789863,
    6.3,
    1000,
    37,
    1000,
  ),
  substance(
    "ozone",
    "Ozone",
    "O₃",
    "#909fff",
    0.22905767012828845,
    1.7787987515586163,
    250,
    6000,
    38.6,
    1000,
  ),
  substance(
    "dirty-water",
    "Polluted water",
    "H₂O*",
    "#a2b27b",
    4e-20,
    8.27025711260823,
    minFloat,
    6000,
    72,
    8000,
    Math.fround(276.15),
    true,
  ),
  substance(
    "alcohol",
    "Alcohol",
    "EtOH",
    "#ebc385",
    9e-20,
    8.391884446078986,
    6.3,
    1000,
    33,
    2000,
    undefined,
    true,
  ),
  substance(
    "salt",
    "Sodium chloride",
    "NaCl",
    "#bdd4da",
    6.211737044295e-8,
    2.8774143233482707,
    6.3,
    515,
    130,
    16000,
    undefined,
    true,
  ),
]
export type Substance = (typeof substances)[number]
export const gases = [
  ...substances.filter((s) => !s.liquidOnly),
  { id: "helium", name: "Helium", symbol: "He", color: "#e898d4", heat: 20.8 },
]
export function saturation(s: Substance, k: number) {
  return Math.min(s.max, Math.max(s.min, s.a * k ** s.b))
}

export function boiling(s: Substance, kPa: number) {
  if (kPa < s.min) return null
  return (Math.min(kPa, s.max) / s.a) ** (1 / s.b)
}

export function phaseAt(s: Substance, k: number, kPa: number) {
  if (k <= s.freeze && kPa >= armstrong) return "Solid"
  const threshold = boiling(s, kPa)
  if (threshold !== null && k < threshold) return "Liquid"
  return "Gas"
}

export function chartExtent(s: Substance) {
  const step =
    s.critical < 80 ? 10 : s.critical < 220 ? 25 : s.critical < 500 ? 50 : s.critical < 1100 ? 100 : 250
  return Math.ceil((s.critical * 1.36) / step) * step
}
