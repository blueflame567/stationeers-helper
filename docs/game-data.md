# Game data and assumptions

## Reference build

Stationeers **0.2.6437.27829** (Steam build **27493365**, December 18, 2026) is the reference for this release. The installed `rocketstation_Data/StreamingAssets/version.ini` and the [developer announcements](https://steamcommunity.com/app/544550/announcements/) identify the Low Orbit content and follow-up fixes. This is a versioned snapshot. The app does not read a player’s game or silently change values when a new patch lands.

## Phase diagram

The [substance table](../src/physics/substances.ts) contains 15 coefficient pairs and their liquid pressure limits. All 60 numbers were checked against the reference build’s `MoleHelper` and `Mole` data. Specific and latent heats come from `Chemistry`. For a visual explanation of the in-game chart, see the [community phase change guide](https://stationeers-wiki.com/Phase_Change_guide).

For constants `A` and `B`, the vapor curve has pressure `P = A × T^B` and inverse `T = (P / A)^(1 / B)`. Internal values use kelvin and kilopascals. Celsius uses an offset of 273.15. The chart clamps the curve at the per-substance minimum and maximum pressures. The probe evaluates the formula directly.

- The low-temperature region freezes at or above 6.3 kPa. Below that pressure the gas stays gaseous. Freezing takes precedence at the freezing temperature. The minimum pressure for liquid can be higher than 6.3 kPa.
- The freezing point follows the lower end of the curve except for water (273.15 K) and polluted water (276.15 K). The stored single-precision constants are preserved.
- The high-temperature limit comes from the upper end of each curve. Higher pressure cannot raise this temperature further. At equal vapor pressure the probe shows the gas side of the boundary.
- Oxygen freezes at about 56.42 K. At 101.325 kPa its boiling point is about 86.54 K. Water at that pressure boils at about 384.01 K in this build.
- The evaporation products for polluted water, alcohol and liquid sodium chloride are steam, methane and pollutant respectively. Helium is included in the gas calculator and has no condensation curve.
- Log pressure starts at 1 kPa. Values below that switch to the linear scale. Temperature limits adapt to the selected substances. The probe shows phase regions, without modeling the amount transferred, latent heat exchange or time to equilibrium.

## Gas calculations

The solver uses `PV = nRT` with `R = 8.3144 kPa·L/(mol·K)` from the game. In an ideal gas mixture a component’s partial pressure is its mole fraction times the total pressure. The energy estimate is the sum of `nᵢ × Cᵢ × T` in joules. The game's `Atmosphere.StateChange` passes total gas pressure to `GasMixture.StateChangeGasses` and `StateChangeLiquids`. Phase links use this same pressure.

A gas pipe adds 10 L per the build’s `Chemistry.PipeVolume`. Presets for the [gas canister](https://www.stationeers-wiki.com/Gas_Canister), [portable tank](https://www.stationeers-wiki.com/Portable_Tank) and [station tanks](https://www.stationeers-wiki.com/Tank) use 64, 790, 6,000 and 50,000 L. Enter the free gas volume for a connected network. The solver assumes a single temperature and no combustion, liquid displacement or reaction products.

## Calculator data

These checks use the build at the top of this document. World mixes, growth requirements and alloy ratios live in the [numeric tables](../src/calculators/data.json). Run `python scripts/calculator-data.py "PATH_TO_STATIONEERS" --check` with Python 3.10 or newer to compare them with the installed XML. The script checks the build and uses only the Python standard library. Omit `--check` to regenerate the tables. A changed build also requires manual review of the equipment and behavior below.

### Atmospherics

- **Room Pressure** uses the gas law above for the start and end states. An empty grid cell is 8,000 L in `Chemistry.GridVolume`. Use measured free volume for obstructions. The Oxite and Nitrice item definitions each hold up to 50 units. The gas quantities in `SpawnContents` are 22.5 mol O₂ and 2.5 mol N₂ per oxite, or 22.5 mol N₂ and 2.5 mol N₂O per nitrice. The pressure estimate assumes all released gas stays in the room, with no filtering, reactions or phase change. It does not check breathability.
- **Pipe Safety** uses total gas pressure and the phase rules above. With a fixed gas amount and rigid volume, pressure scales with absolute temperature until the first phase change. The solver checks the freezing point, pressure bounds and intersections with each vapor curve along the path. A regulated line holds constant pressure. The pressure suggestion checks the entire path again. This cannot establish the amount condensed, pipe damage or time until failure.
- **Gas Mixer** uses the two inlet quantities calculated by the game’s `Mixer` with `IdealGas.Quantity`. At steady flow, each inlet contributes in proportion to its dial share divided by its temperature in kelvin. If the required fraction from inlet one is f, its dial setting is `100 × f × T₁ / (f × T₁ + (1 − f) × T₂)`. Check the actual output after changing feeds. Equal inlet concentrations cannot produce a different concentration. Rounding the dial can change the output.
- The atmospheric presets use `GlobalAtmosphere/Gas` from Mars2, Europa, Venus and VulcanV2. They represent relative gas quantities only. The gas table maps the game’s Volatiles XML name to Methane. The Moon and Mimas have no starting gas mix to normalize. Air is an example mixture. Temperatures and pressures sent between tools stay in K and kPa.

### Electricity

- **Power & Batteries** compares average net watts times duration in seconds with available joules. Station battery capacities come from `PowerMaximum` on the small, medium and large prefabs (1,800,000, 3,600,000 and 9,000,001 J). Each cycle starts from the entered dusk charge. A second check compares total generation with demand over both periods. Daylight, night length and panel output are editable examples. Use measured averages, especially with tracking, storms or obstructions.
- **Circuit Load** compares the peak of two shifts with the weakest cable and any transformer limit. The installed cable descriptions list 5,000 W and 100,000 W. The game’s `PowerTick` tests actual delivered load strictly above a cable’s rating. Transformer output maxima are 5,000, 25,000 and 50,000 W. Enter the dial setting for the downstream branch. Device defaults use prefab `UsedPower` readings for a wall light (50 W), grow light (70 W), electric deep miner (500 W) and active vent (100 W). Override these with observed peaks if operating modes change demand.

### Production and crops

- **Furnace & Alloys** checks the ingredient ratios, output scale and inclusive temperature and pressure bounds from `furnace.xml` and `advancedfurnace.xml`. The advanced furnace accepts the regular recipes as well. The whole-batch plan keeps surplus separate, distinguishes carbon from hydrocarbon steel feeds and applies the 0.25 output scale on five advanced recipes. It does not model remelting, heating from added material or the [Forge sequence](https://steamcommunity.com/app/544550/announcements/).
- **Deep Mining** divides collected dirty ore by observed seconds and compares that rate with the processing rate for all centrifuges. Include unloading delays and use several cycles. World map percentages describe area and are never used to estimate production.
- **Grow Lights** reads base light and dark requirements from `plantliferequirements.xml`. The default cycle of 1,200 seconds comes from `OrbitalSimulation`. The game counts exposure above 1% as lit. The estimate integrates intensity over the lamp interval, taking the stronger light where intervals overlap, and checks the remaining dark time. The actual `PlantRecord` also tracks previous exposure, changing gain and loss rates, and stress from switching. Use measured tray exposure and current traits. A matching daily budget cannot guarantee a stress-free crop.

## Rocket planning

The [Low Orbit announcement](https://steamcommunity.com/app/544550/announcements/) covers the occupied-chair travel restriction and deployment of the orbital launch mount from a large payload bay. The [in-game rocket guide](https://www.stationeers-wiki.com/Ingame_Guides_-_Rockets) describes engine mounting, avionics, umbilicals and ground control. The planner also uses the installed English Stationpedia entries for engines, the chair and payload types.

- Each example is a starting layout. The stack fixes the engine mount at the bottom and the fairing at the top. Intermediate sections can move. A crew compartment uses a separate crew module kit. The illustrated shapes and colors are schematic.
- Hull mass includes 100 kg for the engine mount, 250 kg per ordinary body section, 1,200 kg per crew section and zero for the fairing. These correspond to the game's structural mass contributions. Internals, engines, payload and propellant are excluded. This number alone cannot establish launch capability.
- [Gas tank](https://www.stationeers-wiki.com/Kit_(Rocket_Gas_Fuel_Tank)) kit counts are 1 and 5 for small and medium tanks. [Liquid tanks](https://www.stationeers-wiki.com/Kit_(Rocket_Liquid_Fuel_Tank)) take 1, 5 or 10 kits, and [cargo storage](https://www.stationeers-wiki.com/Kit_(Rocket_Cargo_Storage)) takes 1 or 2. Other listed parts count one print per unit.
- Material totals multiply those counts by the [Rocket Manufactory recipes](../src/rocket/recipes.json). The optional ground equipment adds a surface mount, one uplink for a downlink, and matching tower-side umbilicals. Tower height, tools, assembly materials and connections depend on the physical layout.
- The planner checks the selected equipment, including a chair per passenger, one bay per payload in the same planned section, compatible feeds and mining or scanning equipment. Some checks describe recommended configurations. A different plumbing design may work. Verify placement, pressure, power, available thrust, fuel, launch clearance and landing conditions in game. The planner does not simulate a flight.

## Planet Map

The [atlas](../src/map/atlas.json) covers the 512 × 512 named-region and deep-mining grids for each of six stock worlds in build 0.2.6437.27829. The [importer](../scripts/maps.py) reads the region definitions under `StreamingAssets/Worlds`, resolves names in `Language/english.xml` and follows each world's deep-mining bindings into `Data/mineables.xml`. Vulcan2 uses the shared region definitions in `Vulcan.xml`. Only cells assigned to a region contribute to the region list.

| World | Area | Named regions |
| --- | --- | ---: |
| Mars | The Canyon | 61 |
| Moon | Great Mare | 33 |
| Europa | Colosseum | 40 |
| Mimas | Impact | 42 |
| Venus | Miasma | 129 |
| Vulcan | Foundry | 91 |

Each row contains runs of cells with an exclusive end column, region index and profile index. The app draws its own borders, labels and colors. The grid includes the full map extent. A cell's profile lists the positive entries in its reagent mix, with hydrocarbon shown as Coal. The Moon cell at X 132, Y 469 has no matching profile color in the reference definitions. The app marks it **Unmapped** and preserves it in the area total.

Hovering looks up a single cell. Pinning groups all cells of the same named region by profile, including disconnected patches and small edge cells. Area shares describe map coverage only. The map does not predict production rates, terrain access, modded worlds or custom saves.

To verify the committed tables against a local installation, use Python 3 with Pillow 12.1 or later. Omit `--check` to refresh them after reviewing the build and its region definitions. No game files or Python packages are needed by the running site.

```sh
python scripts/maps.py "PATH_TO_STATIONEERS" --check
```

## Updating the snapshot

1. Identify the exact build and check the release notes. Compare the phase coefficients, limits and heat values with that build. Update the substance table and tests together.
2. Refresh printing costs from an installed game using PowerShell 7. The script reads only the recipe XML and writes numeric material costs.

   ```powershell
   ./scripts/recipes.ps1 -GameDirectory 'PATH_TO_STATIONEERS'
   ```

3. Review changes to kit quantities and assembly rules separately. Confirm representative probes in Stationpedia, run `npm test` and follow the [browser checks](../README.md#develop-and-verify).
