# Privacy, accessibility and language

## Mark up a page

```html
<section data-agent-context="Catalog">
  <button data-agent="create" data-agent-description="Create a product">Add</button>
  <div data-agent-ignore>Private account details</div>
  <input data-agent-sensitive autocomplete="cc-number">
</section>
```

Context gives nearby controls a description. Ignore and sensitive exclude entire subtrees. Use `data-agent-action` for local source hints. Configure custom selectors for private application components, including hidden labels. Review scanner outputs before sharing. Only scan developer-controlled sites and use disposable fixtures. A GET request can itself trigger application behavior.

## Trust boundaries

The SDK sends no raw HTML or form values. Enabling an endpoint sends prompts, recent messages, a pathname, selected semantic labels, workflow metadata and tool descriptions. This can still include personal information. Mark private regions, sanitize prompts and URLs, and avoid confidential tool metadata. Do not treat heuristic filters as data-loss prevention. Session storage keeps only progress metadata. Browser history and platform logs have their own policies.

Use a separate service per project with public knowledge only. Never serve authenticated scans to clients. User prompts, website text and provider output can all be malicious. Confirm tool arguments, bind authorization to the authenticated session on the host server and recheck permissions for every operation. Use plain text. Review guidance for social engineering risk. Never put secrets into frontend configuration. The [deployment guide](./server.md) describes limits and origins.

## Accessible interaction

Use semantic buttons and linked labels. Tab moves between controls. Escape dismisses chat or cancels an active guide. Instructions use a live region. Respect the user's motion and contrast preferences. Keep critical controls clear of fixed headers. Test at zoom and with a real screen reader. Native top-layer dialogs, transformed layouts, mobile keyboards, shadow boundaries and nested frames need site-specific testing.

Use `language: 'fa'` for Persian RTL or `'en'` for English. Supply translated titles and messages in each registered guide. Use `translations` for custom interface strings. Changing language does not automatically translate website content.
