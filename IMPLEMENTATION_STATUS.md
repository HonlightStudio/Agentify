# Agentify 0.1.0 release review

Local preview, 2026-12-20. No public release, registry claim or remote configured. The MIT notice uses “Agentify contributors” because a verified rights holder was not provided.

## Checklist

| Phase | Status | Evidence and scope |
|---|---|---|
| 1 Foundation | Verified | Frozen install in an isolated workspace with pnpm 11.25.0, using cached tarballs and registry metadata. Pinned pnpm 10.24.0 also accepted the frozen lock in lockfile-only mode. Strict TypeScript, Vite builds and lint passed. |
| 2 SDK | Verified | ESM and automatic classic script initialization, dynamic replacement, lifecycle, events, privacy and tool argument checks. |
| 3 Guides | Verified | Real product creation, tab-local resume, wrong-page recovery, pause, retry, gated completion, cancellation, position checks. |
| 4 Characters and chat | Verified | Four original SVG designs, 16 states, custom imagery, launcher fallback, plain text streaming from a fixture, Persian RTL, dark and reduced-motion behavior. |
| 5 Toolkit | Verified | All six commands, local TypeScript AST analysis, role isolation and updates. Packed CLI discovered 7 pages, 92 elements, 38 edges and 2 inferred workflows on Forma. |
| 6 Backend | Verified | .NET 10 build, public manifest retrieval, graph, protocol, demo and controlled HTTP adapters. Live inference remains pending. |
| 7 Integration | Verified | Vanilla, ASP.NET Core and React tours completed. React tarball bundle matched the SDK build by hash. CLI export consumed by running server. |
| 7 Container stack | Blocked | No Docker executable here. Compose runtime and Docker builds require a Docker host. |
| 8 Playground | Verified | Six task scenarios plus navigation mistakes and multi-page continuation. Bilingual guidance and configuration panel. Store chrome remains English. |
| 9 Documentation and artwork | Verified | VitePress static build with link checking. Playwright captured store, chat, settings, spotlight, mascot gallery and a real product GIF. English and Persian READMEs. |
| 10 Quality | Verified | Local checks below. Manual assistive technology and external security review remain pending. |
| 11 Release | Implemented | CI and dependency updates, issue templates, licenses, community files, local package installation and publication instructions. |
| External release checks | Pending | Hosted CI, live model compatibility, package naming and owner approval. |

## Reproduce

Install with `pnpm install --frozen-lockfile`, `pnpm exec playwright install chromium firefox webkit` and `dotnet restore server/server.slnx`. The development run used Node 22.14 and .NET SDK 10.0.403. On the original Windows machine browser binaries were placed on the project drive. Set `$env:PLAYWRIGHT_BROWSERS_PATH="$PWD\.local\browsers"` before running browser checks there.

| Check | Result |
|---|---|
| `pnpm verify` | SDK, CLI, dashboard and docs built. Type checking and ESLint passed. 8 Vitest tests, 3 scanner tests, 33 Playwright checks (11 each on Chromium, Firefox, WebKit). |
| `dotnet build server/server.slnx` and `dotnet test server/server.slnx` | 0 warnings, 0 errors, 14 tests passed. |
| `node --test tests/integration/manifest.mjs` | 1 live CLI → server test passed. |
| `pnpm release` | Dry runs, package contents, consumer imports and CLI init passed. Standalone 69,389 bytes and 24,382 gzip bytes against a 32 KiB gzip ceiling. ESM entry 182 bytes plus 98,187-byte main chunk and 1,449-byte lazy companion chunk. |
| `node examples/check.mjs` after [setup](apps/docs/examples.md) | 3 browser tours passed separately. |

Total 59 automated checks plus three example tours. The docs describe package behavior and operational restrictions. Raw logs and test outputs are ignored. Use [the maintainer guide](CONTRIBUTING.md) to regenerate them.

## Boundaries and next checks

- No live provider credentials were supplied. No live Ollama model was verified. Both adapters use compatible Chat Completions JSON, tested through controlled fixtures. The supplied server buffers replies. A compatible endpoint may stream plain text for explanations.
- Public knowledge only, one project per deployment. No persistent server conversation database, private role retrieval or automatic activation of inferred workflows. Reviewed host flows support reload. The server suggests a single graph hop at a time. Ask again after navigation or choose Replan on failed live targets. Automatic multi-page LLM planning is outside this preview.
- The scanner never clicks business controls. It revisits pages on update and reuses derived records. No dynamic framework inference, redirect traversal or query-based route discovery. Accessible names are heuristic. Closed shadow roots, foreign frames and native top-layer dialogs are outside the guide. Complex sticky layouts, virtualized controls, real mobile keyboards and screen readers need manual host testing.
- Verify Docker on a clean host, then exercise actual providers with non-sensitive fixtures. Recheck package ownership. At review time the registry returned versions for `agentify` and `@agentify/cli` and a 404 for `@agentify/sdk`. This does not confer rights to the scope. Choose controlled names, update workspace references and regenerate locks before distribution.

## Suggested repository metadata

Description — Interactive website guides, animated assistants and an optional self-hosted AI agent for JavaScript applications.

Topics — typescript, javascript-sdk, interactive-guides, product-tours, user-onboarding, ai-assistant, developer-tools, self-hosted, playwright, dotnet, animated-mascot, web-components.

After creating an empty authorized GitHub repository, substitute its actual URL and run

```sh
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
```

Use `assets/branding/social.png` for the repository preview. Enable private security reporting, verify the CI run and review the [unreleased notes](CHANGELOG.md) before tagging.
