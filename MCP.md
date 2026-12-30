# Ask an assistant about a Creator 5 Pro

MCP stands for Model Context Protocol. It lets an assistant discover named tools and request a result. In this project one tool returns printer status, another returns history and another returns an image. You choose which server the assistant can reach.

## Start with the simulator

1. Download the project from GitHub with **Code → Download ZIP** and extract it, or clone the repository. Open a terminal in the folder containing `package.json`.
2. Run `node --version` and check for Node.js 24. Run `npm ci --ignore-scripts`. If you only want the dashboard, run `npm run demo` and open [the simulator](http://127.0.0.1:18716/creator5/).
3. For an MCP client that can start a local process, set the command to `node` and the arguments to the absolute path of `c5-demo.mjs` followed by `--mcp`. The client launches its own process. The web demo can be closed.
4. For example, with the Codex CLI installed, run the following from the extracted directory in a POSIX shell. See the [Codex MCP guide](https://developers.openai.com/codex/mcp/).

```sh
codex mcp add creator5-demo -- node "$PWD/c5-demo.mjs" --mcp
codex mcp list
```

In PowerShell the corresponding registration command is

```powershell
codex mcp add creator5-demo -- node (Resolve-Path .\c5-demo.mjs).Path --mcp
```

Open a new session and check that the server exposes only `creator5_status`, `creator5_journal` and `creator5_camera`. Try asking “Use creator5-demo to tell me the current layer and nozzle temperatures. Which readings are simulated?” All of them are. The server rejects print and control calls. An idle terminal when running the script manually means it is waiting for JSON-RPC input.

## Using ChatGPT on the web

The included servers use **local stdio**. The browser dashboard URL and printer LAN address cannot be entered as MCP endpoints. A ChatGPT subscription alone does not connect a printer.

Where your account and workspace allow it, follow [OpenAI's custom MCP connection guide](https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-apps-in-chatgpt-beta). The current Plugins flow uses **+ → Add custom MCP server**. An administrator must first supply a compatible authenticated HTTPS MCP service or a supported secure tunnel to an MCP service. This release does not ship that remote service. Never forward the printer port, dashboard listener or local shell to the public internet.

If you already operate such a service, configure authentication, review the warning and check the discovered tool list before creating the plugin. Test with synthetic status only. Keep write tools disabled. If you have only this repository, use the local example above.

## Connect a real installation later

Complete the [operator guide](INSTALL.md) first. On the trusted native Linux host, keep `control` set to `false`. Use the project directory as the working directory for a local stdio client.

```sh
pwsh -NoProfile -NonInteractive -File ./creator5-mcp.ps1
```

The client starts this command. Expect the three read tools and `creator5_check` for a prepared job. Verify the unit against its display. Review the check result including `stock.review`, tool mapping, blockers and previous failures. Reading status does not authorize an upload or start.

A connected client may forward tool output to its model provider. Only allow data you intend to share. Exclude the camera and journal if you do not want images, job names or inventory shared. Never paste pairing codes, serial numbers or private configuration into a prompt.

If you deliberately enable control later, require explicit, job-specific human approval and an on-site operator. Check the plate, heads and free spool feed. After a timeout, inspect the display and refresh status before taking any action. Never retry a physical command automatically. See [API details](API.md).

## 13.1 scope

The optional second camera is exclusive to the live dashboard. The MCP camera tool still uses the primary source. Dashboard search does not add assistant permissions or new control tools.

## 13.4 scope

Mobile checks, recent comparison thumbnails and manual timeline marks stay in the dashboard. They add no MCP tools or control grants. A saved assessment still uses the existing private note field.

## 13.5 scope

Support comparison and measurement entry are full-panel features. No new MCP command, automatic action or permission is introduced.

## 13.6 scope

Shared plate trials are a full dashboard operation. No new MCP command or permission is introduced.
