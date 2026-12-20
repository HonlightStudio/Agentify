# Contributing to Agentify

Start with [setup and checks](README.md#develop). Use synthetic data, focused changes, regression tests and a clear description of what a visitor will see. Discuss new public APIs in an issue before a large implementation. Follow the [code of conduct](CODE_OF_CONDUCT.md).

## Maintainer guide

The pnpm workspace includes packages/sdk, packages/cli and apps/playground. The docs are built from apps/docs. The React consumer deliberately installs an npm archive outside the workspace. The server solution also contains its xUnit tests.

- Run `pnpm dev` for the playground, `pnpm docs:dev` for docs and `dotnet run --project server/src/Agentify.Server` for HTTP. Rebuild the SDK after changing package sources. Use `pnpm test` for unit and scanner coverage, `pnpm test:e2e` for all browser projects, `pnpm typecheck` and `pnpm lint` for static checks.
- Format changed TS files with `pnpm exec prettier --write path/to/file.ts`. Keep browser code free of server dependencies. Review every field that crosses the network. Update both READMEs when changing setup.
- After `pnpm build`, run `pnpm release`. Check archive lists, local installation, browser size, name ownership and version alignment. Follow [example checks](apps/docs/examples.md) on the final package. Use a fresh clone and repeat the README commands. Never push a tag from an unverified build.
- For artwork install Python 3 and Pillow. With the playground running locally on port 5173 and Chromium installed run `node scripts/capture.mjs`. Inspect the new screenshots and GIF. Only contribute distributable original artwork.
- Serve the VitePress output in `apps/docs/.vitepress/dist`. Review links, diagrams, accessible names, focus, reduced motion and responsive layouts. Use fresh synthetic screenshots in pull requests.

Use the pull request template. Summarize checks, mention limitations and keep private logs, session files and credentials out of Git. Contributions are licensed under MIT.
