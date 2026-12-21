# Agentify CLI

To check a reviewed public manifest in the developer console, set `AGENTIFY_MANIFEST` to its absolute path and run `pnpm console` from the source workspace. Settings shows the loaded page, control and link counts. Keep role-specific scans private.

Local Playwright discovery, source analysis and manifest validation. Use a local package tarball on Node 22.14 or newer. Install Playwright Chromium before discovery. Run `agentify init`, edit `agentify.config.mjs`, then use `agentify scan`, `agentify validate` and `agentify preview`.

Only scan authorized, isolated test environments with synthetic data. Keep `.agentify/` and authenticated state private. See `apps/docs/cli.md` in the workspace for configuration, safety limits and incremental scans.
