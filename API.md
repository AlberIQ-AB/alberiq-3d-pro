# AlberiQ 3D Pro · Architecture and interfaces

The browser connects through a trusted identity proxy to c5-panel.mjs. The panel loads local assets from c5-web.mjs, serves telemetry and camera frames, and passes journal requests to c5-hub.mjs. The watcher records events and frames. The energy worker samples the optional meter. Keep the journal on a local disk shared by these processes. Private network traffic to the printer and meter uses HTTP.

## MCP

Launch a trusted stdio client with the project as its working directory. Use command `node` and arguments `["c5-demo.mjs","--mcp"]` for the simulator. Send initialize, notifications/initialized, tools/list and tools/call over newline-delimited JSON-RPC. An example request after initialization is

```json
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"creator5_status","arguments":{}}}
```

Try creator5_journal and creator5_camera for synthetic history and an image. For native live use, launch `pwsh -NoProfile -NonInteractive -File ./creator5-mcp.ps1`. Inspect tools/list for the available operations. Require a human decision for each physical action. Treat responses, especially images and job names, as private before granting an AI client access.

## Dashboard reads

Use the authenticated same-origin browser session. These internal HTTP routes may change. The dashboard adds the X-Panel header with value tailscale. The proxy supplies the authenticated login.

| GET under /creator5/ | Response |
| --- | --- |
| status | Printer JSON including nozzle and bed readings |
| overview | Journal JSON including jobs, rolls, history, events and meter |
| camera | Stream of four-byte big-endian lengths followed by JPEG bytes |

A missing measurement is unknown. Use meter.at for freshness, meter.watts for instantaneous demand, meter.kWh for the cumulative reading and meter.price for the current tariff. See the [operator guide](INSTALL.md) for private tariff input. Never use an unattended retry loop for writes.

## Dashboard 5.1

The authenticated panel accepts POST /profiles51 with unique stock IDs and a validated recipe. POST /multi uses X-Settings with parts, mode, project, optional recipe and order (source index per tool). The body contains geometry. A successful preview may return a single-use key for POST /queue-plate. Only the most recent key is valid for up to ten minutes. Queuing and starting are separate. No new MCP write tools.

## Dashboard 5.2

POST /tower52 accepts a mounted M1 spool id and boolean estimate. False creates a queued job only. POST /multi supports optional compact and probe (temp, flow or speed) for generated samples. POST /lab operation apply52 requires a journal revision, entry id, roll, mode and explicit confirmation. No new MCP write tools.
