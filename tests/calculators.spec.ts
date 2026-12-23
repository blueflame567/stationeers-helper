import { test, expect, type Page } from "@playwright/test"
const snapshot = async (page: Page, name: string) => {
  if (process.env.CALC_SCREENSHOTS)
    await page.screenshot({ path: process.env.CALC_SCREENSHOTS + "/" + name + ".png", fullPage: true })
}
test("hub filters symptoms, categories and empty searches", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "Calculators", exact: true }).click()
  const cards = page.locator(".calc-card"),
    search = page.getByRole("searchbox")
  await expect(cards).toHaveCount(9)
  await snapshot(page, "hub")
  for (const [text, name] of [
    ["my pipes burst at night", "Pipe Safety"],
    ["my batteries die overnight", "Power & Batteries"],
    ["why won't my steel smelt", "Furnace & Alloys"],
    ["my plants are dying", "Grow Lights"],
  ]) {
    await search.fill(text)
    await expect(cards.first()).toContainText(name)
  }
  await search.fill("no power")
  await expect(cards).toHaveCount(2)
  await search.fill("notarealsymptom")
  await expect(cards).toHaveCount(0)
  await page.getByRole("button", { name: "Show all tools" }).click()
  await page.getByRole("button", { name: "Electrical" }).click()
  await expect(cards).toHaveCount(2)
  await page.getByRole("link", { name: /Circuit Load/ }).click()
  await expect(page).toHaveURL("/calculators/circuits")
})
test("room handles vacuum, empty fields and saved units", async ({ page }) => {
  await page.goto("/calculators/room")
  const field = (label: string) => page.getByLabel(label, { exact: true })
  await field("Free gas volume").fill("1000")
  await field("Target temperature").fill("300")
  await field("Target pressure").fill("24.9432")
  await field("Net inflow (optional)").fill("2")
  await field("Source").selectOption("Oxite")
  await expect(page.locator(".calc-answer")).toContainText("10 mol")
  await expect(page.locator("dd").filter({ hasText: "5 s" })).toBeVisible()
  await page.getByRole("button", { name: "°C", exact: true }).click()
  await page.getByRole("button", { name: "MPa", exact: true }).click()
  await expect(field("Target temperature")).toHaveValue("26.85")
  await field("Target pressure").fill("0.0249432")
  await page.reload()
  await expect(field("Target temperature")).toHaveValue("26.85")
  await expect(page.locator(".calc-answer")).toContainText("10 mol")
  await expect(field("Source")).toHaveValue("Oxite")
  await field("Free gas volume").fill("")
  await expect(page.locator(".calc-invalid")).toContainText("Free gas volume")
  await page.getByRole("button", { name: "Reset" }).click()
  await expect(field("Free gas volume")).toHaveValue("8000")
})
test("gas links preview a pressure check, restore the prior state and open a phase boundary", async ({
  page,
}) => {
  await page.goto("/calculators/pipes")
  await page.getByLabel("Total gas pressure").fill("1200")
  await page.getByLabel("Pipe type").selectOption("Regulated")
  await snapshot(page, "pipes")
  await page.goto("/gas")
  await page.getByRole("link", { name: "Check pipe safety" }).click()
  await expect(page.getByText(/Previewing copied/)).toBeVisible()
  await expect(page.getByLabel("Pipe type")).toHaveValue("Regulated")
  await page.getByRole("button", { name: "Restore previous" }).click()
  await expect(page.getByLabel("Total gas pressure")).toHaveValue("1200")
  await page.goto("/calculators/mixer")
  await page.getByLabel("Temperature 1").fill("600")
  await page.getByLabel("Temperature 2").fill("300")
  await page.getByLabel("Desired mole share").fill("50")
  await expect(page.locator(".calc-answer strong")).toHaveText("67%")
  await page.getByLabel("Outlet pressure").fill("101")
  await page.getByLabel("Outlet temperature").fill("300")
  await page.getByRole("link", { name: "Check pipe safety" }).click()
  await expect(page.getByLabel("Total gas pressure")).toHaveValue("101")
  await expect(page.locator(".calc-invalid")).toContainText("Expected low")
  await page.getByLabel("Pipe type").selectOption("Regulated")
  await page.getByLabel("Expected low").fill("70")
  await page.getByRole("button", { name: "Keep these inputs" }).click()
  await page.reload()
  await expect(page.getByLabel("Expected low")).toHaveValue("70")
  await page.getByRole("link", { name: /View Oxygen boundary/ }).click()
  await expect(page.getByText("Oxygen properties")).toBeVisible()
})
test("power transfers peak equipment to circuits and flags exact limits", async ({ page }) => {
  await page.goto("/calculators/power")
  await page.getByLabel("Station battery").selectOption("Large")
  await expect(page.getByLabel("Capacity each")).toHaveValue("9000.001")
  await page.getByLabel("Equipment 1").selectOption("Electric deep miner")
  await page.getByLabel("Quantity 1").fill("10")
  await page.getByLabel("Duty 1").fill("10")
  await page.getByRole("link", { name: "Check peak circuit loads" }).click()
  await expect(page.locator(".calc-answer")).toContainText("5,140 W")
  await expect(page.locator(".calc-advice")).toContainText("overload")
  await page.getByLabel("Weakest cable").selectOption("Heavy")
  await expect(page.locator(".calc-advice")).toContainText("fit this branch")
  await page.getByRole("button", { name: "Keep these inputs" }).click()
  await page.goto("/calculators/circuits#v1=bad")
  await page.reload()
  await expect(page.getByText(/transfer was invalid/)).toBeVisible()
  await expect(page.getByLabel("Weakest cable")).toHaveValue("Heavy")
})
test("alloys, mining and lights offer actionable corrections", async ({ page }) => {
  await page.goto("/calculators/alloys")
  await page.getByLabel("Alloy", { exact: true }).selectOption("1")
  await page.getByLabel("Iron available").fill("15")
  await page.getByLabel("Hydrocarbon available").fill("5")
  await expect(page.locator(".calc-advice")).toContainText("Conditions and stock match")
  await page.getByLabel("Alloy", { exact: true }).selectOption({ label: "Astroloy" })
  await expect(page.locator(".calc-advice")).toContainText("advanced furnace")
  await page.goto("/calculators/mining")
  await page.getByLabel("Centrifuges").fill("0")
  await expect(page.locator(".calc-advice")).toContainText("Add 3")
  await page.goto("/calculators/lights")
  await page.getByLabel("Plant 2").selectOption("Mushroom")
  await expect(page.locator(".calc-answer")).toContainText("No shared window")
  await page.getByLabel("Plant 2").selectOption("Tomato")
  await expect(page.locator(".calc-answer")).toContainText("480–900 s")
})
test("phone routes work with storage blocked and both URL endings", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("blocked")
      },
    }),
  )
  for (const name of ["", "room", "pipes", "mixer", "power", "circuits", "alloys", "mining", "lights"]) {
    await page.goto("/calculators/" + (name ? name + "/" : ""))
    await expect(page.locator(name ? ".calc-answer" : ".calc-hub")).toBeVisible()
    if (name) await expect(page.getByText("Storage unavailable", { exact: false }).first()).toBeVisible()
    if (name === "mixer") await snapshot(page, "phone")
    expect(await page.evaluate(() => document.documentElement.scrollWidth), name).toBeLessThanOrEqual(
      360,
    )
  }
})
