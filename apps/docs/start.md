# Quick start

Use Node 22.14 or newer in the Node 22 series and pnpm 10.24.0. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite and select **Create a product**. Follow Products → New product. Select **Next** after entering each valid field, then save. Keyboard users can also press Tab. Try visiting Orders at step two. The guide highlights Products and resumes step two when you open it. This demo stores fictional records in the tab.

![A live guide in the store](/guide.png)

## Install on an ordinary page

Serve `packages/sdk/dist/agentify.min.js` as `/agentify.min.js` from your own site after the SDK build. The classic script exposes `window.Agentify`. Include `data-auto` or `data-endpoint` for automatic initialization.

```html
<a href="/orders" data-agent="orders">Orders</a>
<script src="/agentify.min.js" data-auto data-language="en"></script>
<script>
  const assistant = Agentify.init()
  assistant.registerFlow({
    id: 'orders', title: 'Find my orders',
    steps: [{ target: 'orders', message: 'Select Orders.', waitFor: 'click' }]
  })
  assistant.open()
</script>
```

## Local npm package

Build and pack from the root with `pnpm --filter @agentify/sdk build` then `npm pack ./packages/sdk`. In your application run `npm install /absolute/path/to/agentify-sdk-0.1.0.tgz` and use the named ESM export. These are working package names. Check scope ownership before distribution.

```ts
import { Agentify } from '@agentify/sdk'
const assistant = Agentify.init({ language: 'en', theme: 'auto' })
assistant.open()
```

See the [framework examples](./examples.md) and [server guide](./server.md). Set `endpoint: '/api/agent'` only after configuring the proxy and consent.

## Troubleshooting

If no target appears, inspect its visibility, disabled state, privacy annotations and uniqueness. On a reload register the same flow ID and version before starting another guide. Use a site fallback for SPA routes. For a blank launcher check your CSP and console. Shadow DOM needs permission for injected styles. Load one bundle per window. If browser installation fails, install the browser binaries for the version in the lockfile or configure the Edge channel described in the [CLI guide](./cli.md).
