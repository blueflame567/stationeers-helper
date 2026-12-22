export type TempUnit = "K" | "°C"
export type PressureUnit = "kPa" | "MPa"
export const displayTemp = (k: number, unit: TempUnit) => (unit === "K" ? k : k - 273.15)
export const kelvin = (value: number, unit: TempUnit) => (unit === "K" ? value : value + 273.15)
export const displayPressure = (p: number, unit: PressureUnit) => (unit === "kPa" ? p : p / 1000)
export const pressureKPa = (value: number, unit: PressureUnit) => (unit === "kPa" ? value : value * 1000)
export const round = (value: number, digits = 2) => Number(value.toFixed(digits))
export function fmt(value: number, digits = 2) {
  if (Math.abs(value) > 0 && Math.abs(value) < 0.5 * 10 ** -digits) return value.toExponential(2)
  return value.toLocaleString("en-US", { maximumFractionDigits: digits })
}
