# Implementation plan

Build a self-hosted Stationeers workbench with directly linkable tools. Keep calculations in testable TypeScript and ship static assets through a single Docker service.

1. **Establish the evidence.** Record the installed game build and current release notes. Check phase curves, the gas law, rocket parts and assembly constraints against game data. Check the simulator license and pin a working upstream revision.
2. **Build the shell.** Use React, TypeScript and Vite for shared navigation, dark styling, accessible controls and responsive layouts. Start on the phase diagram. Keep the core tools local and document external resources used by the upstream simulator.
3. **Implement thermodynamics.** Plot phase boundaries for each supported substance. Support pointer, keyboard and numeric probing, unit changes and mixture partial pressures. Add a gas calculator that solves each gas-law variable. Test boundary cases and round trips.
4. **Integrate IC10.** Clone the requested simulator, isolate its build and serve its editor under the same origin. Retain upstream notices. Verify the editor and execution controls in a browser.
5. **Implement rocket planning.** Support ordering and configuring rocket parts for the current game mechanics. Check the build against game constraints and generate a useful parts list. Allow saving and reloading designs.
6. **Ship and verify.** Provide a production Dockerfile, Compose service, smoke checks and setup guide. Check desktop and mobile behavior, direct routes, simulator assets and calculation tests. Commit each milestone, then publish the finished repository on GitHub and verify the remote revision.
7. **Map six worlds.** Join named regions with deep-mining profiles at the source grid resolution. Generate data tables without bundling game assets. Draw an interactive map, keep ores hidden by default, and test point lookups, whole-region summaries and touch controls before staging and deploying.

8. **Launch the calculator collection.** Verify game data, add symptom search, connect related calculations and ship all eight new tools together after testing calculation boundaries, storage, mobile layouts and deployed paths.

## Acceptance criteria

- In-game units and build provenance are visible, with approximations explicitly identified.
- All tools are usable from the same navigation. Core actions yield reproducible results.
- A clean checkout can be built from the documented instructions, including the pinned IC10 source.
- Keep game binaries, raw assets, personal configuration, credentials and generated build output out of Git.
