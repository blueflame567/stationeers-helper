import { room } from "./room/index.ts"
import { pipes } from "./pipes/index.ts"
import { mixer } from "./mixer/index.ts"
import { power } from "./power/index.ts"
import { circuits } from "./circuits/index.ts"
import { alloys } from "./alloys/index.ts"
import { mining } from "./mining/index.ts"
import { lights } from "./lights/index.ts"
import { active, check, type Tool, type Values } from "./model.ts"
export const tools: Record<string, Tool> = {
  room,
  pipes,
  mixer,
  power,
  circuits,
  alloys,
  mining,
  lights,
}
export function incoming(slug: string, hash: string) {
  if (!hash) return
  if (!hash.startsWith("#v1=") || hash.length > 8192 || !["pipes", "circuits"].includes(slug))
    throw Error("Unsupported transfer.")
  const data = JSON.parse(decodeURIComponent(hash.slice(4)))
  if (!data || typeof data !== "object" || Array.isArray(data) || !Object.keys(data).length)
    throw Error("Invalid transfer.")
  const fields = tools[slug].sections(data).flatMap((s) => s.fields)
  const v = active(fields, data)
  for (const [k, x] of Object.entries(data)) {
    const f = fields.find((item) => item.key === k)
    if (
      !f ||
      typeof x !== "string" ||
      x.length > 64 ||
      (!(x === "" && slug === "pipes" && ["cold", "temp", "pressure"].includes(k)) && check([f], v))
    )
      throw Error("Invalid field.")
    if (slug === "pipes" && (k === "mode" || k === "liquid" || (k === "pmix" && x !== "Custom")))
      throw Error("Unexpected pipe setting.")
    if (slug === "circuits" && !/^(qty|device|shift|watts|groups)/.test(k))
      throw Error("Unexpected circuit setting.")
    const preset = f.options?.find((o) => o.value === x)?.apply
    if (preset && Object.entries(preset).some(([key, value]) => data[key] !== value))
      throw Error("Preset and reading do not match.")
  }
  if (
    slug === "pipes" &&
    fields.some((f) => f.key !== "mode" && f.key !== "liquid" && !Object.hasOwn(data, f.key))
  )
    throw Error("Incomplete transfer.")
  if (
    slug === "circuits" &&
    fields.some((f) => /^(qty|device|shift|watts|groups)/.test(f.key) && !Object.hasOwn(data, f.key))
  )
    throw Error("Incomplete equipment list.")
  return data as Values
}
