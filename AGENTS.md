# Working in this repository

- Read PLAN.md for the implementation sequence and ROADMAP.md for current scope. Keep setup and verification instructions in README.md.
- Keep each tool in its own feature directory. Share layout, formatting and common physical constants. Put calculation logic in pure modules and test it independently of the UI.
- Track the game version and sources for mechanical changes. Verify numeric constants against the corresponding build. Preserve the game's units internally and convert at display boundaries.
- Use the pinned upstream IC10 source and preserve license notices. Keep deployment adjustments outside the upstream checkout.
- Check type safety, tests, production build and affected browser workflows before shipping. Check Compose and the served routes when deployment changes.
- Make focused commits. Never commit game executables, personal save data, access tokens, dependency caches or generated bundles.
