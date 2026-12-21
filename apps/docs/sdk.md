# SDK and events

`Agentify.init(config?)` returns one assistant per loaded module. Subsequent calls patch its settings. Destroy the instance when permanently unmounting. Use the exported TypeScript types `Config`, `Flow`, `Step`, `Tool` and `Assistant`.

| Setting | Default and behavior |
|---|---|
| endpoint | Unset keeps chat local. Use a trusted HTTP service. |
| brand, language, translations | Agentify, en or fa. Override individual English UI keys with a string dictionary. |
| theme, highlightColor, mode | auto follows OS. light and dark force appearance. Use a CSS color for the ring and spotlight or highlight for shading. |
| mascot | mimo. See [characters](./characters.md). |
| maxElements, excludeSelectors, redact | 60 items. Additional exclusion selectors and a function from string to sanitized string. |
| timeout, budget | 25000 ms per request or tool and 30 requests per instance. |
| router | Optional function accepting a change callback and returning an unsubscribe function. |

Set `--agentify-primary` on the document for the main button color. Set `--agentify-highlight` for a CSS default.

| Method | Effect |
|---|---|
| open(), close(), toggle() | Control the conversation panel. Closing cancels pending requests. |
| hide(), show() | Change widget visibility while keeping state. |
| ask(text) | Returns a promise. Unique local title matches take priority, ties fall through to suggestions or remote planning. |
| registerFlow(flow), startFlow(id), stopFlow() | Register or replace a guide, start it, or cancel and clear saved progress. |
| registerTool(tool) | Add an allowed operation. Returns a removal function. |
| updateConfig(patch), setState(state) | Merge options or preview a character expression. |
| on(event, handler), off(event, handler) | Subscribe or unsubscribe. on returns an unsubscribe function. |
| destroy() | Abort work, remove DOM, listeners and observers. |

Events include `open`, `close` and `destroy` without payloads, `state` with a mascot state, `message` with plain text, `progress` with { phase, index, id }, `result` with the tool return value and `error` with the failure. Avoid logging private payloads.

## Write a workflow

```ts
import { Agentify } from '@agentify/sdk'
const a = Agentify.init()
a.registerFlow({
  id: 'create', version: 1, title: 'Create a product',
  steps: [
    {target: 'products', message: 'Open Products.'},
    {route: '/products', target: 'new-product', message: 'Choose New product.'},
    {target: 'product-name', message: 'Enter the name and choose Next.', waitFor: 'change'},
    {target: 'price', message: 'Enter a price and choose Next.', waitFor: 'change'},
    {target: 'product-form', message: 'Save your product.', waitFor: 'submit'}
  ]
})
a.startFlow('create')
```

Use stable `data-agent` keys, HTML IDs or CSS selectors. Unique role and name pairs such as `button:Save` are a fallback. Avoid ambiguous labels. Supply `route` as a pathname. When the visitor navigates elsewhere the guide highlights a visible same-site link to that route or a preceding navigation step. Without a usable link it offers Continue to the configured path. Navigation keeps the step index until the original interaction occurs. Use click (default), change, submit, navigation, element (advance on appearance) or next (manual). For ordinary document loads use click before a link and register the same version on both pages. Progress expires after 30 minutes. Browser storage restrictions may prevent resume.

For `waitFor: 'change'` on editable text, search, email, URL, phone, number and textarea fields, **Next** replaces **Pause**. The field must contain nonblank input and pass browser validation. A valid change also advances on blur, including Tab. Use a pure `canAdvance: () => boolean` to add an application-specific check for these fields. The SDK checks input locally without storing or sending the value. Steps with a custom `complete` condition keep their own completion logic. Select menus continue to advance on selection.

`when: () => boolean` skips a step when false. `optional: true` skips missing targets. `next: () => number` returns a zero-based branch index. The steps length completes the tour. Backward branches are capped at 20. `complete: () => boolean` can check a success indicator. Make callbacks pure and cheap. A submit event indicates a client action only. Check actual business success with a completion condition. `timeout` defaults to 45000 ms. Recovery offers retry or cancellation. Skip can bypass a guide step and grants no permissions.

## Tools

```ts
import { Agentify } from '@agentify/sdk'
const a = Agentify.init({ endpoint: '/api/agent' })
a.registerTool<{ productId: string }>({
  name: 'preview', description: 'Open a local product preview',
  parameters: { type: 'object', properties: { productId: {type:'string', pattern:'^[0-9]+$'} }, required:['productId'] },
  requireConfirmation: true,
  execute: ({ productId }, signal) => {
    signal.throwIfAborted()
    document.getElementById('preview-' + productId)?.focus()
    return productId
  }
})
```

All model tool requests require confirmation even if the optional flag is false. Use trusted JSON schemas and honor the abort signal. Cancellation cannot undo committed side effects. Results go to the local result event. The server cannot execute browser code. See [safety](./safety.md).
