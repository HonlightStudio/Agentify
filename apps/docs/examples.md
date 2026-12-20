# Example applications

All three examples demonstrate a one-step reading-list tour without provider credentials. From the repository root, install dependencies with `pnpm install` and run `pnpm --filter @agentify/sdk build` first. In each example, select **Start tour**, then **Save for later**. The success message is local to this view.

## Vanilla JavaScript

Run `node examples/vanilla/serve.mjs` and visit [the HTML example](http://127.0.0.1:4200). The server exposes exactly the example page and standalone bundle. To move it to your own site, serve `packages/sdk/dist/agentify.min.js` at /agentify.min.js and copy the script blocks in `examples/vanilla/index.html`.

## ASP.NET Core

The .NET 10 Minimal API serves the same static HTML and bundle from the compiled output. Start it with `dotnet run --project examples/aspnet --urls http://127.0.0.1:4201` and visit [the .NET example](http://127.0.0.1:4201). Its project file copies both files at build time. Keep provider keys exclusively in the separate agent service.

## React

The isolated npm app consumes a locally packed SDK. From the repository root

```sh
node -e "require('node:fs').mkdirSync('.local',{recursive:true})"
npm pack ./packages/sdk --pack-destination .local
cd examples/react
npm install
npm run build
npm run dev
```

Open the URL Vite prints. The component in `examples/react/main.jsx` initializes Agentify after mount, keeps the instance in a ref and destroys it during effect cleanup. Mount once near the application root. The tarball name includes the version. Update its dependency path when testing another version. To replace a tarball under the same name, regenerate the example's local npm lock and dependency tree.

## Verify all three examples

After building the SDK and React example, return to the repository root and close any existing example servers. Run

```sh
pnpm exec playwright install chromium
dotnet build examples/aspnet
node examples/check.mjs
```

The check starts each app in turn on ports 4200–4202, completes the tour in Chromium and verifies that the page has a single widget and no uncaught browser errors.
