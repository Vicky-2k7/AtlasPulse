# AtlasPulse Intelligence — Python service

This folder holds the Python backend for **AtlasPulse Intelligence** (grounded
answers and the Daily Briefing). It owns the AI/model integration and the fact
collection from public sources. The React UI and the optional Node worker call
it over HTTP with JSON.

## Why Python here

The AI boundary is a server-side data-processing and model-orchestration task:
fetch public facts (GDELT, USGS, Frankfurter, NASA APOD), build a grounded
prompt, call an OpenAI-compatible model, validate the JSON response and drop
ungrounded facts. Python is a good fit for that backend/AI layer, while the
existing React/TypeScript UI, Leaflet map and Vite build stay unchanged.

## Language boundaries and communication

```
Browser (React/TypeScript)
   |  POST JSON {question} or {type:"briefing"}
   |  to VITE_INTELLIGENCE_ENDPOINT (for example http://127.0.0.1:8788/api/intelligence)
   v
Python service (services/intelligence, standard library only)
   |-- GET  /health, /api/health     -> {status, service, model:{configured, mode}}
   |-- POST /api/intelligence        -> answer or briefing (when body.type == "briefing")
   |-- POST /api/briefing            -> Daily Briefing
   |-- public fact fetch via urllib  -> GDELT, USGS, Frankfurter, NASA APOD
   |-- POST OpenAI-compatible model  -> INTELLIGENCE_API_URL
   v
JSON response matching src/features/intelligence/engine.ts (mode: "live")
```

Alternative same-origin path: deploy `server/worker.mjs` in front. Set
`INTELLIGENCE_SERVICE_URL` to this service; the worker proxies
`/api/intelligence` and `/api/briefing` to Python. The browser then uses
`VITE_INTELLIGENCE_ENDPOINT=/api/intelligence` and needs no CORS.

When `VITE_INTELLIGENCE_ENDPOINT` is empty, the browser uses its own
deterministic Demo Mode and never calls this service.

## Configuration

Server-only environment variables (never prefix with `VITE_`):

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `INTELLIGENCE_API_URL` | For live answers | empty | OpenAI-compatible chat completions URL |
| `INTELLIGENCE_API_KEY` | For live answers | empty | Bearer key for that model |
| `INTELLIGENCE_MODEL` | For live answers | empty | Model name |
| `INTELLIGENCE_HOST` | No | `127.0.0.1` | Bind address |
| `INTELLIGENCE_PORT` | No | `8788` | Bind port |
| `ALLOWED_ORIGINS` | No | `http://127.0.0.1:5173,http://localhost:5173` | Comma-separated browser origins allowed by CORS |
| `INTELLIGENCE_PROVIDER_TIMEOUT` | No | `8` | Seconds per public fact request |
| `INTELLIGENCE_MODEL_TIMEOUT` | No | `30` | Seconds per model request |

Without the three model variables, the service starts and `/health` reports
`model.configured: false`; answer and briefing requests return
`503 NOT_CONFIGURED` with a safe message. No key is ever returned or logged.

## Setup and run

Requires Python 3.10 or newer. There are no third-party packages; the standard
library is enough.

```bash
# from the repository root
python -m services.intelligence
# or with a custom port
INTELLIGENCE_PORT=8788 python -m services.intelligence
```

Set the three model variables in the shell or a git-ignored `.env.local`
loaded by your process manager. Then point the frontend at the service at
build/dev time:

```bash
VITE_INTELLIGENCE_ENDPOINT=http://127.0.0.1:8788/api/intelligence npm run dev
```

On Windows the launcher may be `py -m services.intelligence` or `python`.
For a worker-proxied deployment, set `VITE_INTELLIGENCE_ENDPOINT=/api/intelligence`
and set `INTELLIGENCE_SERVICE_URL` on the worker to this service origin.

## Tests

```bash
python -m unittest discover -s services/intelligence/tests -t .
```

The tests use injected fake transports only. They make no external network
calls and do not need a model key.

## Limits

- This service does not store conversations, user data or a durable cache.
- The live model path is untested with real credentials in this repository.
- Only public facts from the four listed sources are collected; credentialed
  REST Countries and OpenAQ data are not used as grounding facts.
- Prompt-injection mitigation is limited to treating fetched content as data,
  JSON-only output validation and dropping facts with unknown source ids.
