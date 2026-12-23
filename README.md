# Stationeers Helper

[Open Stationeers Helper](https://stationeershelper.com/)

An independent, self-hosted workbench for Stationeers. The current reference is **0.2.6437.27829**, the December 18, 2026 hotfix for the [Low Orbit update](https://steamcommunity.com/app/544550/announcements/). See [game data and assumptions](docs/game-data.md) for the source of each calculation.

| Page | What you can do |
| --- | --- |
| **Phase Diagram** · `/` | Click or drag to move the probe, or focus the plot and use the arrow keys. Hold Shift for larger steps. Pick a substance by name or tick several boxes to compare curves. Select a comparison row to inspect its properties. |
| **[Calculators](https://stationeershelper.com/calculators)** · `/calculators` | Search nine tools by name, category or symptom. Try “pipes burst at night” or “no power”. |
| **Gas Calculator** · `/gas` | Solve for pressure, volume, temperature or molar amount. Set a vessel size, enter mixture parts and follow a phase link to inspect that gas at the calculated conditions. |
| **Planet Map** · `/map` | Browse 396 regions across Mars, the Moon, Europa, Mimas, Venus and Vulcan. Search by region, pin a location and optionally reveal deep-mining zones. |
| **IC10 Simulator** · `/ic10` | Write IC10, attach devices and run or step through code. The editor uses the [Stationeers Code Simulator](https://github.com/Stationeers-ic/stationeers-code-simulator) with its own local saves. |

Use the magnifying glass on the diagram to zoom the temperature (X) and pressure (Y) axes independently, up to 64× around the probe. **Fit** restores the full view.

Once zoomed, hold the middle mouse button and drag to pan. On a touchscreen, switch on **Pan** and drag with one finger. Switch **Pan** off to move the probe again. If you pan past the probe, **Center probe** brings it back into view at the current zoom.

Turn on **Snap** below the diagram to follow the closest visible phase boundary across all selected substances. The probe names the active substance above its readings. In a comparison, diamonds mark intersections. Click or drag within 10 pixels of a diamond to see both substances and their exact crossing conditions. If all boundaries are outside the zoomed view, the probe moves freely.

## Calculators

Choose a tool, replace the sample readings with your own and look for the result alongside the inputs. On a phone, **View result** jumps to the explanation. Select **How this works** for assumptions and formulas. Each page saves its inputs in this browser. **Reset** restores the starting example for that tool.

| Tool | Example question |
| --- | --- |
| [Room Pressure](https://stationeershelper.com/calculators/room) | How much gas or ice will fill this room, and how long will it take? |
| [Pipe Safety](https://stationeershelper.com/calculators/pipes) | Which component changes phase first overnight? |
| [Gas Mixer](https://stationeershelper.com/calculators/mixer) | Which dial setting accounts for different inlet temperatures? |
| [Gas Calculator](https://stationeershelper.com/gas) | How many moles are in my tank? |
| [Power & Batteries](https://stationeershelper.com/calculators/power) | Do I need storage or more generation? |
| [Circuit Load](https://stationeershelper.com/calculators/circuits) | Which loads should run at different times? |
| [Furnace & Alloys](https://stationeershelper.com/calculators/alloys) | Can this furnace and stock produce my requested batch? |
| [Deep Mining](https://stationeershelper.com/calculators/mining) | How many centrifuges can keep up with the observed ore rate? |
| [Grow Lights](https://stationeershelper.com/calculators/lights) | Can these plants share one timer? |

Use **Check pipe safety** from either gas tool, then enter the expected low temperature. If the mixture crosses a boundary, open that point in the Phase Diagram. **Check peak circuit loads** sends the power calculator’s equipment list to Circuit Load. Verify which loads can run together. **Keep these inputs** accepts a preview and **Restore previous** discards it. Transfers use a URL fragment and include the copied readings. Later changes stay in the current tool.

The tools use a supported game snapshot and measurements you provide. See [calculator data and limitations](docs/game-data.md#calculator-data) before relying on an estimate.

## Planet Map

Choose a world and hover over the map to read a region name. Click or tap to move the pin. The sidebar keeps that selection while you explore elsewhere. Search for a region to jump to it, use **+** and **−** to zoom, drag to pan and choose **Fit** to see the whole world. Focus the map and use arrow keys for single-cell steps or Shift with an arrow for ten cells.

**Show ores** starts off. Turn it on to see the deep-miner ores under the pointer and the ores at your pin. **All mining zones** groups every cell in the pinned region by its mining profile. Percentages show the share of the region covered by each profile. The browser saves your world and a pin for each world. Reloading hides mining spoilers again.

The grid runs from 0 to 511 on each axis, with the origin at the top left. These are map indices. For coverage, build details and known gaps, see the [map data notes](docs/game-data.md#planet-map).

## Run with Docker

A regular checkout includes the IC10 source. You need Docker with the Compose plugin. No game installation, database or API key is required.

```sh
git clone https://github.com/blueflame567/stationeers-helper.git
cd stationeers-helper
docker compose up --build -d
docker compose ps
```

Open [localhost on port 8080](http://localhost:8080). [The health endpoint](http://localhost:8080/health) returns `ok`. Set `PORT=80` in a local `.env` file to use port 80, or set `PORT=127.0.0.1:8080` to listen only on the host. Place a TLS reverse proxy in front of the service for an HTTPS deployment.

```sh
docker compose stop
docker compose start
```

The image builds with Node 24 and serves static files through Nginx. Document requests revalidate on reload. Fingerprinted bundles can be cached. After an upgrade, reload an already-open tab to see the new version.

The diagram, calculator, map and IC10 editor save your work in this browser. Phase links open the specified substance and conditions. Once you edit a linked chart, reloading restores your edits. A different browser, hostname, protocol or port has separate storage. Export anything you need to keep before clearing site data.

The simulator loads localized device catalogs and images from `assets.ic10.dev`. Those resources require an internet connection. The other tools work entirely from this server.

Rocket Planner is disabled. Old `/rockets` bookmarks open the Phase Diagram and existing mission saves stay in the browser. To restore the planner, set `rocketPlannerEnabled` in [src/features.ts](src/features.ts) to `true` and rebuild. The source and tests remain in the repository.

## HTTPS on Linux

The hosted site runs [Caddy](https://caddyserver.com/docs/automatic-https) as a separate Compose project. It stays up when the web container changes. Point your domain at the server, allow TCP ports 80 and 443 and ensure the HTTP certificate challenge path reaches Caddy. When using Cloudflare, use [Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/) once the origin certificate is valid.

1. Set `PORT=127.0.0.1:18080` in the app's `.env` and start the app. Check `curl -fsS http://127.0.0.1:18080/health`.
2. Copy `deploy/edge` to a persistent directory outside the release tree. In that directory's `.env`, set `SITE_HOST` to your domain. Optionally set `LEGACY_HOST` to the old IP address to let users access saves on that HTTP origin. It defaults to localhost.
3. From the persistent directory, run `docker compose config --quiet`, then `docker compose up -d`. Preserve the named volumes for automatic certificate renewal.
4. Check that HTTP redirects to HTTPS with paths and queries intact. Verify `/health` over HTTPS and run the browser suite with `TEST_URL` set to the HTTPS origin.

## Develop and verify

Use Node 24 and npm. The first development start builds the separate Vue simulator in an ignored staging directory. The React workspace then starts through Vite.

```sh
npm ci
npm run dev
```

```sh
npm run check
npm test
npm run build
npx playwright install --only-shell chromium
npm run test:ui
```

The browser suite starts a local preview by default. Set `TEST_URL` to a running deployment to exercise the same flows there. Tests use isolated browser contexts. CI builds the Docker image and runs the suite on every push and pull request.

To check a diagram update on a running instance, run `npm run test:ui -- --grep "axis zoom"` with `TEST_URL` set. The check verifies that changing one axis leaves the other scale intact, preserves the probe temperature and restores both scales with **Fit**.

Run `npm run simulator` to rebuild the editor after changing its integration. The upstream source lives in [vendor/ic10](vendor/ic10) at [0652526](https://github.com/Stationeers-ic/stationeers-code-simulator/commit/065252655f63604db887211088a3fb2d045b96d1). The [MIT notice](vendor/ic10/LICENSE) also ships at `/simulator/LICENSE.txt`. [The build script](scripts/ic10.mjs) adapts routing, layout and local saves, and leaves out the upstream analytics and social embeds. The pinned interpreter may lack newer game instructions.

## Project guide

- [Issue rules and contributions](CONTRIBUTING.md)
- [Mechanics, source notes and update procedure](docs/game-data.md)
- [Implementation plan](PLAN.md) and [roadmap](ROADMAP.md)
- [Repository conventions](AGENTS.md)

Stationeers and its game content belong to their respective owners. This project ships no game installation, save files or executable game code.
