<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/branding/dark.svg">
  <img src="assets/branding/logo.svg" width="228" alt="Agentify">
</picture>

# Agentify

**Give visitors a guide inside your product.** One script highlights the next control, explains what to do and waits for the visitor to act.

**[Try the live demo →](https://honlightstudio.github.io/Agentify/)** Choose **Create a product** to follow Mimo through the store. No installation, account or API key required. The demo uses local workflows and fictional data.

[![MIT license](https://img.shields.io/badge/license-MIT-5146cf)](LICENSE)
[![TypeScript](https://img.shields.io/badge/SDK-TypeScript-3178c6)](packages/sdk)
[![.NET 10](https://img.shields.io/badge/server-.NET_10-512bd4)](server)
[فارسی](README.fa.md) · [SDK reference](apps/docs/sdk.md) · [Watch the demo](assets/demos/product.gif) · [Run the playground locally](apps/playground/README.md) · [Self-hosting](apps/docs/server.md)

![A visitor creates a product in the running Forma store with guidance from Mimo](assets/demos/product.gif)

A visitor asks how to create a product. Mimo points to Products, follows the visitor to the editor and waits while they enter a name and a price. The visitor saves the product. You control which tasks are available, what leaves the page and whether a language model participates.

## Try it locally

Use Node 22.14+, pnpm 10.24.0 and, for the optional service, .NET 10. From the repository root

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Choose **Create a product**. At step two visit Orders to test recovery, or reload to resume. **Customize** changes the character, theme, language, spotlight and position. Try Persian to see RTL guidance. The fictional store stays in English.

| [Store](assets/screenshots/store.png) | [Conversation](assets/screenshots/chat.png) |
|---|---|
| ![Forma store](assets/screenshots/store.png) | ![Local chat](assets/screenshots/chat.png) |

## Add Agentify to a site

Build with `pnpm --filter @agentify/sdk build`. Copy `packages/sdk/dist/agentify.min.js` to your static directory.

```html
<script src="/agentify.min.js" data-auto data-language="en"></script>
```

For ESM, run `npm pack ./packages/sdk` from this repository and `npm install /path/to/agentify-sdk-0.1.0.tgz` in your app. Import `{ Agentify }` from `'@agentify/sdk'`. Package names are provisional. No public install or CDN is assumed. The CLI name already exists on npm. Use these local artifacts only.

See working [HTML](examples/vanilla), [React](examples/react) and [ASP.NET Core](examples/aspnet) integrations and [startup commands](apps/docs/examples.md).

### A guide without an AI key

Put `data-agent="products"` on the navigation link and `data-agent="new-product"` on the creation button. Register this flow on each participating page.

```js
const assistant = Agentify.init()
assistant.registerFlow({
  id: 'create', title: 'Create a product', version: 1,
  steps: [
    { target: 'products', message: 'Open Products.', waitFor: 'click' },
    { target: 'new-product', route: '/products', message: 'Select New product.' }
  ]
})
assistant.open()
```

Local chat matches titles and offers task buttons. Add optional steps, branches and success checks using the [workflow API](apps/docs/sdk.md).

### Connect an agent

```js
assistant.updateConfig({ endpoint: '/api/agent' })
await assistant.ask('Where can I see orders?')
```

Run `dotnet run --project server/src/Agentify.Server` in another terminal. The playground proxies `/api` to port 5080. Enable its server switch. The default demo provider uses deterministic matching. For model-backed chat, set `AGENTIFY_AI_PROVIDER` to `openai` or `ollama`, provide `AGENTIFY_AI_MODEL` and the compatible `AGENTIFY_AI_BASE_URL` ending in `/v1`, and inject `AGENTIFY_AI_API_KEY` on the server if needed. See [.env.example](.env.example) and the [HTTP contract](apps/docs/server.md).

## Developer console

Run `pnpm console` in an interactive terminal **instead of** the standalone agent command. Open the console address printed there and paste the temporary access key. The server and console start together. Keep the key private.

![Agentify developer console with synthetic requests](assets/screenshots/console.png)

Inspect HTTP success rates, error codes, response times and traffic for the past hour. Filter the last 500 events, export JSON or adjust timeout and model context limits until restart. The screenshot uses synthetic traffic. The console listens on loopback only and is disabled by default. Offline tours and the public Pages demo send it no events.

[Setup, permissions and retention](apps/docs/console.md)

### Make it yours

![Mimo, Mochi, Boo and Orbit](assets/branding/gallery.png)

```js
assistant.updateConfig({
  mascot: { preset: 'mochi', name: 'Pip', size: 60, position: 'bottom-left' },
  theme: 'auto'
})
```

Use `mascot: false` for a conventional button or supply an image, per-state artwork or renderer. [Character guide](apps/docs/characters.md) · [Live configuration screenshot](assets/screenshots/customize.png)

## Map your website

Run against an authorized disposable test site. Edit `agentify.config.mjs` after initialization. For the playground, set `baseUrl` to the URL printed by Vite.

```sh
pnpm --filter @agentify/cli build
pnpm exec playwright install chromium
node packages/cli/dist/cli.js init
# Set baseUrl and exclusions before scanning
node packages/cli/dist/cli.js scan
node packages/cli/dist/cli.js validate
node packages/cli/dist/cli.js inspect
node packages/cli/dist/cli.js preview
node packages/cli/dist/cli.js scan --update
```

Review `.agentify/manifest.json`, then set `AGENTIFY_MANIFEST` to its absolute path on the agent host and restart. Keep authenticated profiles private. [Scanner options and manifest format](apps/docs/cli.md)

## Architecture

```mermaid
flowchart LR
  A[Authorized test site] --> B[Playwright CLI]
  S[Local AST hints] --> B
  B --> C[Reviewed public manifest]
  C --> D[Agent service]
  E[Host app] --> F[Browser SDK]
  F --> G[Local guide and chat]
  F <-->|Optional HTTP| D
  D <-->|Optional| H[Model provider]
```

Only the browser SDK runs on the visitor's page. The development scanner stays outside the bundle. The server prioritizes known flows, searches the navigation graph and validates provider replies. Any service implementing the HTTP contract can replace it.

## Self-hosting and safety

`docker compose up --build` builds the demo and internal agent. Open the playground on port 5173 of the Docker host. The Compose recipe is pending runtime verification. For a public service configure TLS, authentication, quotas, allowed origins and a separate reviewed public manifest per project.

- No default telemetry or provider requirement. The SDK excludes control values and raw HTML. Mark private regions with `data-agent-ignore` and sensitive controls with `data-agent-sensitive`.
- Inspect labels, routes and prompts before enabling remote processing. Never put provider keys in JavaScript.
- The model cannot click controls. Register tools explicitly, validate arguments and enforce permissions in your application. Tool calls require confirmation.

Read the [security policy](SECURITY.md) and [privacy and accessibility notes](apps/docs/safety.md).

## Status and limits

| Area | Release status |
|---|---|
| Script and ESM SDK, bilingual guides, four mascots | Implemented and exercised in real browsers |
| Scanner, literal JS/TS/JSX hints and public navigation graph | Tested on local fixtures and the playground |
| Demo agent | Tested locally without credentials |
| OpenAI-compatible and Ollama adapters | Controlled HTTP fixtures only |
| Docker and hosted CI | Configuration supplied, external verification pending |

Target current Chromium, Firefox and WebKit engines. The runtime depends on modern browser APIs. No legacy browser build. Host-authored guides resume across pages. Generated plans refer to current live elements. Re-ask after navigation. The scanner follows allowed links, skips redirects and query routes, and revisits pages on update. Cross-origin frames, closed shadow roots and complex custom controls may need host integration. [Detailed readiness](IMPLEMENTATION_STATUS.md) · [Roadmap](ROADMAP.md)

## Develop

```sh
pnpm exec playwright install chromium firefox webkit
dotnet restore server/server.slnx
dotnet build server/server.slnx
dotnet test server/server.slnx
pnpm verify
node --test tests/integration/manifest.mjs
pnpm release
pnpm docs:dev
```

`pnpm verify` builds the SDK, CLI, playground and docs, checks types and lint, and runs local unit, scanner and browser tests. `pnpm release` checks the 32 KiB gzip budget and installs both tarballs locally. It never publishes.

[Contribute](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Changelog](CHANGELOG.md) · [MIT license](LICENSE)
