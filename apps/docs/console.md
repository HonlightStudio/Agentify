# Developer console

Use the console on a trusted development machine to inspect the local ASP.NET agent. It is separate from the SDK and the static playground. The interface starts in Persian. Select **English** to switch languages.

## Start and connect

Install Node 22, pnpm and the .NET 10 SDK. From the repository root run

```sh
pnpm install --frozen-lockfile
pnpm console
```

The launcher starts the API on port 5080 and a separate console at `http://127.0.0.1:5081/`. Stop any previous agent first. Open the exact address printed in the terminal. Paste the generated key into the password field. If your package runner redirects terminal output, use `node scripts/console.mjs` in an interactive terminal. Keep the terminal private. Stop the process with Ctrl+C.

Run `pnpm dev` in a second terminal and enable **Use configured server** in the playground. Ask a question that does not match an existing flow. Refresh the console to see the request. Local workflows, scanner activity and the GitHub Pages demo are independent of this service.

## Understand the data

- **Overview** uses the last 60 minutes within the retained events. It shows request count, HTTP success percentage, errors, nearest-rank P95 latency in milliseconds, five-minute traffic buckets and the most common successful actions. HTTP success does not measure task completion or model quality.
- **Activity log** shows agent requests and changes to runtime limits. Filter by event and status. Export JSON downloads every matching retained event across pages. On Overview, export downloads the aggregated sample instead. Timestamps in JSON use UTC. The dashboard displays local time and refreshes on demand.
- **Settings** shows provider, model, key presence, allowed origins, request budget and knowledge counts. Change timeout (1–120 seconds) and model context budget (256–65,536 characters) for subsequent requests. A stale update returns 409. Discard local edits and refresh before retrying. The demo provider does not use a model context. Keep the client timeout in sync.
- The process keeps at most 500 events in memory. Restarting clears history and edits. Use `Agent__TimeoutSeconds` and `Agent__ContextChars` in the server environment for persistent defaults. See [server configuration](./server.md).

## Access boundaries

The default agent command leaves the console off unless `AGENTIFY_CONSOLE_TOKEN` is present. The launcher generates 32 random bytes for each run. You can override the port with `AGENTIFY_CONSOLE_PORT` or supply a dedicated high-entropy unpadded base64url token (43–128 characters) through a secret manager. A supplied token is not printed. Rotate it by replacing the value and restarting. Never reuse an AI key.

The management API binds to IPv4 loopback, checks Host and Origin, and requires a bearer token. After 12 failed checks in a minute it returns 429 for invalid credentials. The UI keeps its key in memory and locks after ten idle minutes, on reload or on manual lock. Locking does not revoke a copied key. Anyone with the key and local connectivity has full console rights. This single-operator tool does not provide multi-user accounts or durable audit records.

Keep this listener off public reverse proxies and untrusted networks. The included Docker Compose stack does not expose it. The console records status, time, duration and a limited result category or updated limits. It excludes prompts, page paths, input values, credentials, IP addresses and response text. Review external server/proxy logs separately. Handle downloaded reports as private data.

## Verify

Build the Debug server with `dotnet build server/server.slnx`. Install Chromium with `pnpm exec playwright install chromium` and run `node tests/integration/console.mjs`. The check starts an isolated demo provider on temporary loopback ports. Set `CAPTURE_CONSOLE=1` to regenerate the README screenshots using synthetic requests.
