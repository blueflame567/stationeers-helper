# Contributing

## Issue rules

1. Search [open and closed issues](https://github.com/blueflame567/stationeers-helper/issues?q=is%3Aissue) first. Add evidence to an existing report if it covers the same behavior.
2. Use the bug or feature template. Describe one problem or proposed change per issue. Name the affected tool and the outcome in the title.
3. Give steps someone else can repeat. Include the exact values, units, mixture parts, rocket sections or minimal IC10 program. Show the expected result alongside the observed one.
4. For a game discrepancy, include the Stationeers build, branch, relevant mods and a Stationpedia reading or measured example. For a layout problem, include the browser and window dimensions.
5. Remove credentials, addresses, private saves and personal information from screenshots and logs. Do not upload game binaries or proprietary assets. Keep discussion focused on the software.
6. For feature requests, describe the play scenario and how to test the result. Reports that need more information may remain open pending a reproducible example.

The bug template applies the `bug` label. Feature requests receive `enhancement`.

## Resolving reports

Reproduce the issue, add a regression check where practical and verify the affected workflow. Reference the issue in a focused commit or pull request. Close a resolved report after verification and link duplicates to their existing report. Reopen a report if the same steps still fail on the current release.

## Code changes

Keep calculations independent of rendering. Document game version changes in [the data notes](docs/game-data.md). Keep simulator changes in `scripts` and preserve the upstream license. Run the [verification commands](README.md#develop-and-verify) and inspect the affected desktop and phone layouts before submitting a change.
