// Stage the pinned Vue project outside the upstream tree. Only static files ship.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { resolve } from "node:path"

const staging = resolve(".ic10")
const output = resolve("public/simulator")
const upstream = resolve("vendor/ic10")
const lock = resolve("scripts/ic10-lock.json")
const refresh = process.argv.includes("--update-lock")
if (!refresh && !process.argv.includes("--force") && existsSync(output + "/index.html")) process.exit(0)

mkdirSync(staging, { recursive: true })
const pkg = JSON.parse(readFileSync(upstream + "/package.json", "utf8"))
// Use the simulator's original interpreter. Cypress is not needed to bundle it.
delete pkg.dependencies.cypress
delete pkg.dependencies["@types/cypress"]
pkg.dependencies.ic10 = "4.3.1"
pkg.dependencies["codemirror-lang-ic10"] = "0.3.10"
pkg.dependencies.primevue = "3.53.0"
writeFileSync(staging + "/package.json", JSON.stringify(pkg))
if (!refresh) copyFileSync(lock, staging + "/package-lock.json")
function run(...args) {
  execFileSync(process.execPath, args, { cwd: staging, stdio: "inherit" })
}
run(process.env.npm_execpath, refresh ? "install" : "ci", "--ignore-scripts", "--no-audit", "--no-fund")
if (refresh) copyFileSync(staging + "/package-lock.json", lock)
for (const path of ["src", "public", "tsconfig.json", "tsconfig.node.json", "vite.config.ts"]) {
  cpSync(upstream + "/" + path, staging + "/" + path, { recursive: true })
}

function patch(path, pattern, replacement) {
  const file = staging + "/" + path
  const original = readFileSync(file, "utf8")
  const next = original.replace(pattern, replacement)
  if (original === next) throw Error("Unexpected IC10 source in " + path)
  writeFileSync(file, next)
}

// Host only the editor. Leave the upstream analytics scripts and social widgets out.
writeFileSync(
  staging + "/index.html",
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>IC10 Simulator</title></head><body><div id="app"></div><script type="module" src="/src/main.ts"></script></body></html>',
)
patch("src/router.ts", "createWebHistory()", "createWebHistory(import.meta.env.BASE_URL)")
copyFileSync("scripts/simulator.css", staging + "/src/host.css")
patch("src/main.ts", 'import "./style.scss"', 'import "./style.scss"\nimport "./host.css"')
patch("src/components/InstructionsBar.vue", "v-model:position", ":position")
patch("src/App.vue", /<SocialButtons\s*\/>/, "")
patch("src/ui/AddDevice.vue", "/public/icons/", "/icons/")
patch("src/components/Header.vue", /<Avatar image="https:.*?\/>/, '<i class="pi pi-microchip" />')
patch(
  "src/components/Header.vue",
  /window\.localStorage\.clear\(\)/g,
  'Object.keys(localStorage).filter(key => !key.startsWith("stationeers:")).forEach(key => localStorage.removeItem(key))',
)
patch(
  "src/core/Save.ts",
  "window.localStorage.setItem(newName, saveData)",
  'if (newName.startsWith("stationeers:")) throw Error("Reserved script name")\n\twindow.localStorage.setItem(newName, saveData)',
)
// Avoid shell-specific npm resolution in upstream's version banner.
const versions = JSON.parse(readFileSync(staging + "/package-lock.json", "utf8")).packages
const deps = Object.fromEntries(
  ["ic10", "codemirror-lang-ic10"].map((name) => [
    name,
    { version: versions["node_modules/" + name].version },
  ]),
)
patch(
  "vite.config.ts",
  /const \{ status, stdout, stderr \} = spawnSync[\s\S]*?\}\)/,
  "const stdout = JSON.stringify(" + JSON.stringify({ dependencies: deps }) + ")",
)
patch("vite.config.ts", /manualChunks\(id\) \{[\s\S]*?\n\s*\},\s*\n\s*\},/, "},")
patch(
  "vite.config.ts",
  'base: "/",',
  'base: "/simulator/", css: {preprocessorOptions:{scss:{api:"modern-compiler", silenceDeprecations:["import","legacy-js-api"]}}},',
)
run("node_modules/vite/bin/vite.js", "build", "--outDir", output, "--emptyOutDir", "--logLevel", "warn")
copyFileSync(upstream + "/LICENSE", output + "/LICENSE.txt")
