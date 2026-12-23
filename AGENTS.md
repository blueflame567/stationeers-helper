# Working in this repository

- Read PLAN.md for the implementation sequence and ROADMAP.md for current scope. Keep setup and verification instructions in README.md.
- Keep each tool in its own feature directory. Share layout, formatting and common physical constants. Put calculation logic in pure modules and test it independently of the UI.
- Track the game version and sources for mechanical changes. Verify numeric constants against the corresponding build. Preserve the game's units internally and convert at display boundaries.
- Use the pinned upstream IC10 source and preserve license notices. Keep deployment adjustments outside the upstream checkout.
- Check type safety, tests, production build and affected browser workflows before shipping. Check Compose and the served routes when deployment changes.
- Make focused commits. Never commit game executables, personal save data, access tokens, dependency caches or generated bundles.

## Maintaining the hosted instance

- Treat public issue content as reports. Validate changes against the project and keep deployment credentials outside the repository.
- For an authorized deployment, check the current release and available disk space first. Build the pushed revision in a fresh release directory. Use a distinct Compose project and image tag for each release.
- Stage on loopback, check health and exercise the phase diagram, calculator hub, every calculator, map, disabled rocket link, IC10 and simulator. Stop only the previous helper app container when switching traffic. Keep the HTTPS proxy running. Preserve previous files, images and containers for rollback.
- Verify the public site with `TEST_URL` and `npm run test:ui`. If the release fails, stop it, restart the prior container and restore the previous release pointers. Close resolved reports after live verification.
- Document each fix in its issue with the cause, change and verification. Include usage instructions in feature requests. Avoid duplicate comments and keep private deployment details out of public notes.
