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

The authenticated panel accepts POST /library53 for save and favorite operations. The overview includes private profiles. Use saved53 to select a matching profile for slicing. The server verifies spool assignments again before reuse.

## Dashboard 12.4

See [MCP setup](MCP.md) for the local client and ChatGPT transport distinction. Dashboard routes are internal and authenticated. A local stdio server is not an HTTP endpoint.

- GET /overview includes calibration, service, quality, inventory and queue data. idle124 is null when insufficient fresh readings exist. The demo supplies synthetic rehearsal cases.
- POST /queue100 takes job, from, to and rev. Use queue, later or removed as the destination. A stale revision fails.
- POST /review77, /tech120 and /objects72 review prepared jobs. POST /print-result records a physical result. POST /products110 and /production109 manage versions and batches.
- Launch checks return firmware and mapping124 when available. Full leveling is the default. Never cache or reuse a nonce. The bridge checks control policy independently. The public panel has no outlet or timer route.

## Dashboard 13.1

The live panel exposes a boolean `secondaryCamera` in preferences. GET `/creator5/camera-secondary` has the same owner, host, origin and X-Panel checks and binary framing as the primary feed. Each JPEG has a four-byte unsigned big-endian size prefix. The route returns 404 when disabled and 429 at five concurrent viewers. A missing, old or invalid snapshot closes the stream. Display an unavailable state until new frames arrive. Do not infer the condition of the bed from a disconnected stream.

Search and filters run on loaded records. Choosing a search result opens a view or job review. The existing launch and acknowledgment checks still apply.

## Dashboard 13.4

The 13.2–13.4 workflow uses existing overview, layer, trace and review data. No new write route, launch argument or credential is needed. A structured result uses the current 240-character note field with three lines prefixed by `[O] `, `[H] ` and `[A] `. Other notes are free text. Exact path digests take precedence over names. A saved assessment whose digest conflicts with the earlier job is excluded. Ambiguous filenames are skipped. The camera comparison uses the run identifier and receipt time within one browser tab.

## Support screening in 13.5

Full job review and trial slices optionally include 'sim85.access135'. It contains 'best' and 'above' (nullable straight sections with mm, layer, z, x, y and type), 'blocked' and 'pinched' (nullable worst single-layer cell counts), scanned layers and issue codes. X/Y identifies a sample near the end of the section. Missing data or a null section cannot certify clearance. No additional write endpoint.

The screen samples external bridges, walls, perimeters and bottom surfaces on a 0.25 mm grid. It considers the local extrusion height and the highest earlier model or support centre line in a 3 × 3 neighbourhood. The model allowance is 0.01 mm and the support search extends 0.35 mm below the path bottom. Each straight move is scored separately. The access check uses a nominal 2 mm strip along ±X and ±Y against model paths in the same layer. It ignores tool angle, access in Z, adjacent heights, material flex and the actual line width. Separate parts can obstruct a ray. Thin-footprint hints use the existing first-layer estimate, under 2 mm across and at least 3 mm long.

Arcs, unknown deposits, missing heights, invalid positions and the work limit can cause partial results. The screen has a 12 million unit budget including 8,000 units per layer. It runs only in trial and review analysis. The compact simulator remains a separate rehearsal.

## Plate comparisons in 13.6

Trial responses from bench54 include parts136 in input order with source digest, slot, rotation and model bounds when known. hash136 identifies the exact sliced bytes. The browser requests one trial per row, then a combined trial. Existing idle and revision checks apply. No new endpoint.

The estimate uses the replay change count and waste, the slicer total material per tool and first-layer contact analysis. Recorded elapsed time requires a unique job for the filename, an exact path digest and a complete non-manual run with valid start and end times. Conflicting assessment hashes are excluded. Split elapsed time requires all rows to match. The same reference can be used for repeated copies. Times can include operator delays and do not imply print quality.

## 14.0 read module

The existing authenticated GET paths retain their URLs, content types and panel-header requirements. The read module receives data providers from the hub. Its interface excludes dispatch and physical controls. Request authentication still precedes routing. The POST handler remains in the hub.
