# Agent server

The SDK can guide visitors without any server. Set `endpoint` to opt in to remote planning. This sends the user message, recent history and semantic UI data to that service. Configure consent, redaction and retention before enabling it.

## Local development

For private request reports and runtime settings, [start the developer console](./console.md) instead of launching a second copy of the agent.

Use the .NET 10 SDK. From the repository root run

```sh
cd server
dotnet restore
dotnet build
dotnet test
dotnet run --project src/Agentify.Server
```

Check health at `http://localhost:5080/health` and OpenAPI at `http://localhost:5080/openapi/v1.json`. The development playground forwards `/api` to this port. Environment variables must be exported into the process. Plain `dotnet run` does not load .env files.

## Provider setup

| Variable | Meaning |
| --- | --- |
| AGENTIFY_AI_PROVIDER | `demo` (default), `openai`, or `ollama` |
| AGENTIFY_AI_MODEL | Exact model name, mandatory outside demo |
| AGENTIFY_AI_BASE_URL | Chat Completions base, including /v1. Defaults to https://api.openai.com/v1 or `http://localhost:11434/v1` for Ollama |
| AGENTIFY_AI_API_KEY | Server-side secret for providers requiring bearer authentication |
| AGENTIFY_ALLOWED_ORIGINS | Exact comma-separated browser origins without trailing slash. Defaults to localhost and 127.0.0.1 over HTTP on port 5173 |
| AGENTIFY_MANIFEST | Trusted path to one reviewed public manifest.json |
| Agent__TimeoutSeconds | Deadline per request, default 25 |
| Agent__RequestsPerMinute | Global fixed window per process, default 30 |
| Agent__ContextChars | Serialized user context ceiling, default 16000 |

For local Ollama, start its service and install a chat model supporting JSON output. Example with an already installed model in PowerShell

```powershell
$env:AGENTIFY_AI_PROVIDER = "ollama"
$env:AGENTIFY_AI_MODEL = "llama3.2"
dotnet run --project server/src/Agentify.Server
```

For OpenAI-compatible deployments set provider to `openai`, choose a model accepting `max_tokens` and `response_format: { type: "json_object" }`, and inject the key through a secret manager. Use HTTPS. The Ollama adapter shares the same wire format. Both are exercised with HTTP fixtures. Model behavior, compatibility and costs must be evaluated against your actual endpoint. Add another provider by implementing `IProvider.Respond` and registering it in Program.cs. A small direct HTTP adapter keeps the protocol and response size limits explicit.

## Planning and isolation

A unique title match wins first. For a known destination the planner searches up to eight links breadth-first and suggests the first live matching link. Use stable data-agent IDs on navigation links. Resubmit a question after navigation to compute a new path. Demo mode matches labels or retrieves a short description, with no inference. Other requests can call a configured provider once. The request retains up to 32 enabled controls, four turns and eight relevant public findings. Responses are buffered, with an 800-token generation budget and a 64 KiB HTTP response limit. No automatic retries or server-side conversation storage.

Set AGENTIFY_MANIFEST to the absolute path of a reviewed public CLI export and restart. Version 1 pages, navigation and elements are read once. Inferred workflows are never activated automatically. A named non-public profile is rejected. Run a separate instance for each site. Anyone reaching the endpoint could query the public knowledge. Never mount privileged exports or accept client-controlled manifest paths. Client claims about tools and workflows describe possible UI responses only. Validate every plan inside the SDK and enforce permissions on the host.

## Replaceable HTTP protocol

POST `/api/agent` with `Content-Type: application/json`. Required fields use exact spelling. The route excludes query strings. Example

```json
{
  "message": "Where are products?",
  "route": "/",
  "language": "en",
  "elements": [{"id":"nav","name":"Products","role":"link","enabled":true,"description":""}],
  "flows": [{"id":"create","title":"Add item","description":"Prepare a draft"}],
  "tools": [],
  "history": [{"role":"user","content":"Help"}],
  "status": "idle"
}
```

Use unique IDs and tool names. Each tool carries name, description and parameters (a JSON Schema object). History roles are user or assistant. Requests accept up to 200 elements, 64 flows, 24 tools, 32 history items and 2,000 characters in the message.

A 200 response contains exactly `type`, `message` and these type-specific fields

| type | Additional fields |
| --- | --- |
| explain, ask_user, complete | none |
| start_flow | flowId |
| request_tool | name, parameters (argument object) |
| guide | steps (one to eight) |

```json
{"type":"guide","message":"Select Products.","steps":[{"action":"highlight","targetId":"nav","instruction":"Select Products.","waitFor":"click"}]}
```

Actions are highlight, spotlight, scroll_to, show_tooltip, wait_for_click, wait_for_change, wait_for_navigation and wait_for_element. waitFor is click, change, navigation or element. The server checks enabled snapshot IDs and registered names. Argument schema validation and execution belong to the host SDK. Treat every string as untrusted plain text. No executable expressions or arbitrary selectors are part of the protocol.

## Deployment and troubleshooting

From the repository root run `docker compose up --build` and open the playground on port 5173 of the Docker host. nginx forwards agent requests to the private service. Compose reads provider settings from the root .env file. Use a container-reachable provider URL. Loopback inside a container points to that container. For a manifest add a read-only volume on the agent service and set AGENTIFY_MANIFEST to its in-container path.

For public use terminate TLS, restrict hosts, add user authentication, per-user quotas and abuse monitoring upstream. CORS and Origin checks cannot authenticate nonbrowser clients. Review proxy logging and provider retention. Avoid recording prompts, raw payloads or keys. Changing an origin requires restarting the service.

| Status | Check |
| --- | --- |
| 400 / 415 | Field names, field sizes, duplicates, content type |
| 403 | Browser origin allowlist |
| 413 | Kestrel request limit of 64 KiB |
| 429 | Global request budget |
| 502 | Provider compatibility, malformed plans, oversized context |
| 504 | Deadline or cancellation |
