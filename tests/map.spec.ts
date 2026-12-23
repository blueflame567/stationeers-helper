import { test, expect } from "@playwright/test"

test("the six maps hide spoilers until revealed and reset on reload", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "Planet Map" }).click()
  const reveal = page.getByRole("switch", { name: "Show ores" })
  await expect(reveal).not.toBeChecked()
  await expect(page.locator(".deposits")).toHaveCount(0)
  await reveal.click()
  for (const [name, region, ore] of [
    ["Mars", "Tharsis Rise South", "Coal"],
    ["Europa", "Western Ice Flats", "Iron · Copper · Silicon"],
    ["Moon", "Vallis Liama", "Cobalt"],
    ["Mimas", "Supercrater North West", "Silver"],
    ["Vulcan", "Dante's Valley", "Iron"],
    ["Venus", "Rose Valley", "Silver"],
  ]) {
    await page
      .locator(".world-picker")
      .getByRole("button", { name: new RegExp("^" + name) })
      .click()
    await expect(page.locator(".map-place h2")).toHaveText(region)
    await expect(page.locator(".pin-ore strong")).toHaveText(ore)
    await expect(page.getByRole("application")).toHaveAccessibleName(new RegExp("^" + name))
  }
  await page.reload()
  await expect(page.locator(".map-place h2")).toHaveText("Rose Valley")
  await expect(reveal).not.toBeChecked()
  await expect(page.locator(".deposits")).toHaveCount(0)
})

test("hover reads the pointer independently of a pinned multi-zone region", async ({ page }) => {
  await page.goto("/map")
  const canvas = page.getByRole("application")
  await expect(canvas).toBeVisible()
  const box = (await canvas.boundingBox())!
  const pos = (x: number, y: number) => ({
    position: { x: (x / 512) * box.width, y: (y / 512) * box.height },
  })
  const reveal = page.getByRole("switch")
  const tooltip = page.getByRole("tooltip")
  await canvas.hover(pos(383, 74))
  await expect(tooltip).toContainText("Callisto Flats")
  await expect(tooltip).not.toContainText("Nickel")
  await canvas.click(pos(383, 74))
  await expect(page.locator(".map-place h2")).toHaveText("Callisto Flats")
  await expect(page.locator(".deposits")).toHaveCount(0)
  await reveal.click()
  const zones = page.getByRole("list", { name: "Mining zones in this region" }).getByRole("listitem")
  await expect(zones).toHaveCount(3)
  await expect(zones).toContainText(["Nickel", "Silver", "Iron + Copper + Silicon"])
  await expect(zones).toContainText(["41.7%", "29.2%", "29.1%"])
  await canvas.hover(pos(427, 27))
  await expect(tooltip).toContainText("Iron · Copper · Silicon")
  await expect(tooltip).not.toContainText("Nickel")
  await canvas.hover(pos(459, 57))
  await expect(tooltip).toContainText("Silver")
  await expect(page.locator(".pin-ore strong")).toHaveText("Nickel")
  await canvas.click(pos(459, 57))
  await expect(page.locator(".pin-ore strong")).toHaveText("Silver")
  await expect(zones).toHaveCount(3)
  await reveal.click()
  await expect(zones).toHaveCount(0)
  await page.reload()
  await expect(page.locator(".map-place h2")).toHaveText("Callisto Flats")
  await expect(reveal).not.toBeChecked()
})

test("search, zoom, panning and keyboard controls keep the pin tied to a grid cell", async ({
  page,
}) => {
  await page.goto("/map")
  const search = page.getByRole("searchbox")
  await search.fill("callisto fl")
  await search.press("Enter")
  await expect(page.locator(".map-place h2")).toHaveText("Callisto Flats")
  const coords = page.locator(".map-place small")
  await expect(coords).toHaveText("X 383 · Y 79")
  await expect(page.locator(".map-tools output")).toHaveText("2×")
  const canvas = page.getByRole("application")
  await canvas.press("ArrowLeft")
  await expect(coords).toHaveText("X 382 · Y 79")
  const box = (await canvas.boundingBox())!
  await page.mouse.move(box.x + 100, box.y + 90)
  await page.mouse.down()
  await page.mouse.move(box.x + 250, box.y + 180, { steps: 5 })
  await page.mouse.up()
  await expect(coords).toHaveText("X 382 · Y 79")
  await page.getByRole("button", { name: "Fit", exact: true }).click()
  await expect(page.locator(".map-tools output")).toHaveText("1×")
})

test.describe("phone map", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 800 } })
  test("tap pins the region and the world picker works on a phone", async ({ page }) => {
    await page.goto("/map/")
    const canvas = page.getByRole("application")
    await expect(canvas).toBeVisible()
    const box = (await canvas.boundingBox())!
    await canvas.tap({ position: { x: (383 / 512) * box.width, y: (74 / 512) * box.height } })
    await expect(page.locator(".map-place h2")).toHaveText("Callisto Flats")
    await page.getByRole("switch").tap()
    await expect(page.getByRole("listitem")).toHaveCount(3)
    await page.getByRole("combobox", { name: "World" }).selectOption("vulcan")
    await expect(page.locator(".map-place h2")).toHaveText("Dante's Valley")
    await expect(page.locator(".pin-ore strong")).toHaveText("Iron")
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })
})
