# Discover a website

Run the development CLI on your own test site. It uses a fresh Playwright Chromium context, works without an API key and keeps data on disk. Avoid real accounts and production data.

## First scan

From the repository root, after installing dependencies, run the following.

```sh
pnpm --filter @agentify/cli build
pnpm exec playwright install chromium
node packages/cli/dist/cli.js init
```

Edit `agentify.config.mjs` to point at a running test application. For a local playground on port 5173 use `http://localhost:5173`. If needed, set the environment variable `AGENTIFY_CHROMIUM_CHANNEL=msedge` to use an installed Edge browser.

```sh
node packages/cli/dist/cli.js scan
node packages/cli/dist/cli.js validate
node packages/cli/dist/cli.js inspect
node packages/cli/dist/cli.js preview
node packages/cli/dist/cli.js scan --update --json
```

The packaged binary is named `agentify`. Use a locally installed tarball until publication. Commands are non-interactive. Failures exit with status 1. Paths resolve from the working directory. Use `--config path.mjs` for another trusted local JS module. Configuration executes as code.

| Command       | Result                                                                              |
| ------------- | ----------------------------------------------------------------------------------- |
| init          | Writes a starter module and refuses to replace an existing file                     |
| scan          | Visits allowed paths breadth first and writes a new manifest                        |
| scan --update | Revisits pages to detect changes and reuses derived records when fingerprints match |
| validate      | Checks version, fields, page references, unique IDs, profile and site               |
| inspect       | Prints the elements grouped by page                                                 |
| preview       | Prints a terminal view of outgoing links and candidate form workflows               |

`--json` returns the scan report for scans and the validated manifest for read commands. Keep logs private.

## Configuration

```js
export default {
  baseUrl: 'http://localhost:3000',
  output: '.agentify',
  scan: {
    maxPages: 40,
    maxDepth: 3,
    routes: ['/catalog'],
    include: ['/**'],
    exclude: ['/account/**', '/logout', '/payment/**'],
    respectRobotsTxt: true,
    settleMs: 600,
    timeoutMs: 15000,
  },
  privacy: { ignoreInputValues: true, excludeSelectors: ['.internal'] },
  sources: ['src/routes.tsx'],
  profiles: { editor: { storageState: '.auth/editor.storage.json' } },
  overrides: 'agentify.overrides.json',
}
```

Omit `sources`, `routes` and `profiles` when unused. Paths in `routes` are additional depth-zero seeds, useful for SPAs with buttons instead of anchors. Adjust `settleMs` for late rendering. The default budget is 100 pages and five hops. Include and exclude use minimatch path globs. The scanner follows same-origin anchors, preserves trailing slashes and drops fragments. Query links, redirects, long identifier paths and common destructive paths are excluded. Use a canonical URL. An inaccessible robots file fails the scan except for HTTP 404. Rules apply to Agentify by default.

No automatic clicks, input values, form submissions or business actions are part of discovery. The browser blocks cross-origin HTTP, mutations via non-GET/HEAD methods, WebSockets and service workers. This can prevent a site from rendering fully. Site JavaScript still runs, and even GET can change state on unsafe sites. Run only on authorized, isolated test deployments. Review exclusions, route names, page titles, accessible labels and attributes for private data. Mark sensitive subtrees with `data-agent-ignore` or `data-agent-sensitive`. Detection is heuristic.

Use `scan --profile editor` only with a developer-provided, short-lived test storage state. Read commands take the same flag. Authenticated scans write to `.agentify/profiles/editor/`. Restrict access to the whole directory and keep it outside public web roots and source control. The bundled server only loads a public profile. Never repurpose privileged results as public data.

## Manifest v1

The canonical `.agentify/manifest.json` includes version, profile, baseUrl and the following collections.

| Field          | Records                                                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| pages          | Route, title and SHA-256 semantic fingerprint                                                                                     |
| elements       | Route, ID, role, name, visibility, enabled state, description, context, action, locator hints, validation, ARIA and relationships |
| navigation     | Anchor edges with from, to and the source element ID. Destination may be beyond the scan budget                                   |
| workflows      | Unverified form field sequences with targets in DOM order                                                                         |
| staticFindings | Source hints with file, line, kind and literal value                                                                              |

Each collection includes source and heuristic confidence. Prefer a unique `data-agent` on each guide target. IDs fall back to HTML id then a document index, which can drift. Locator hints include role and name pairs as well as CSS. Duplicate IDs on one route fail validation. Separate JSON files mirror pages, elements, navigation and workflows. `report.json` lists counts and changed, unchanged and removed routes. Keep manual corrections in a separate `agentify.overrides.json` file. Rescan to apply edits.

```json
{
  "elements": [
    {
      "route": "/catalog",
      "id": "new",
      "name": "Add item",
      "description": "Opens the item editor"
    }
  ]
}
```

Set `AGENTIFY_MANIFEST` to the absolute path of a reviewed public manifest before starting the [server](./server.md). Restart after updates. The planner uses route edges to identify the first visible link on a path. Review inferred workflows before manually registering them in the SDK.

## Local source analysis

The TypeScript AST adapter reads JS, JSX, TS and TSX files or directories under `sources`. It detects static route literals, field names, semantic hints and `data-agent-action` annotations. A finding never causes a visit or grants a capability. Source hints remain separate from observed browser facts. Exclude sensitive source trees explicitly. DOM exclusions do not guarantee filtering of static code. Scanning never uploads source files. Dynamic expressions, hash routing, deeply nested frames, closed components and full framework route semantics are outside this adapter. To extend it, implement the exported `SourceAdapter` interface and pass an `adapters` array to `scanSite(config, options)`. Run the CLI only during development or CI.
