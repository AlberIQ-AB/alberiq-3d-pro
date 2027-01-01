# AlberiQ 3D Pro · Installation and operator guide

Read the [license](LICENSE) before installing. Individuals, schools and nonprofit associations can install the app free of charge for the purposes in section 2. A school operator may administer the school installation only for that school. Keep access restricted to authorized users.

The printer display name can still show Creator 5 Pro. The app name is AlberiQ 3D Pro. The /creator5/ URL, PWA identity, MCP tool names and Compose project identifier stay unchanged for existing installations.

## First time here?

Start with the simulator on a laptop. Leave your printer off or continue using it normally. These steps do not need a printer address.

1. Choose **Code → Download ZIP** on GitHub, extract the archive and open a terminal in the folder containing `package.json`.
2. Install [Node.js 24](https://nodejs.org/en/download) if needed. Run the following in that folder.

~~~sh
node --version
npm ci --ignore-scripts
npm run demo
~~~

3. Open [the local dashboard](http://127.0.0.1:18716/creator5/). Check for **SIMULATOR** and version **15.1**. Try the reprint scenarios and **Simulate alert**. Stop the terminal process with Ctrl+C.
4. For assistant access, follow the [MCP guide](MCP.md). For real hardware, continue below. Do not copy any simulator data to a live installation.

If the command is missing, reopen the terminal after installation. If npm cannot find the package file, check your directory. If the port is occupied, stop your earlier demo before starting another copy.

### Upgrading from a previous preview

Wait for the printer to finish and cool. Save an isolated [backup](RECOVERY.md), note the installed revision and test the new version in a separate directory. Do not run two watchers against the same printer or share a live journal between versions. Verify access with control disabled. Check inventory, tool assignment and local slicing prerequisites before an attended baseline with full leveling. Roll back using the previous release together with its own backup.

## Compatibility

Use Node.js 24 for the simulator and setup. The live target is a trusted, single-user Linux host with local access to one Creator 5 Pro in LAN mode. Other models and firmware combinations need separate verification. The live Compose profile uses Linux host networking. The demo needs no printer, account or private files. See the [quick start](README.md).

## First installation

1. Use a dedicated unprivileged Linux account. Work in a new private directory with the extracted source. Keep a separate clean checkout for contributions.
2. Run `umask 077`, `npm ci --ignore-scripts` and `npm run setup` on the host. Open the printed single-use link within ten minutes. For a remote machine, forward the port from your workstation with `ssh -N -L 18718:127.0.0.1:18718 user@host` first. Keep the link private.
3. Enter the printer LAN address, serial and Device ID, exact Tailscale login and full Tailscale hostname without scheme. Choose a time zone and use one accounting currency for all prices. Leave meter fields empty unless configured. Setup creates private configuration files with owner-only permissions and refuses to replace existing files.
4. Configure a dedicated HTTPS origin through Tailscale Serve. Route /creator5/ to the loopback HTTP listener on port 18715, preserving Host and using the proxy-provided identity. Restrict access to your devices. Never expose the upstream or enable public forwarding. Local users can forge proxy headers.
5. Choose one runtime below. Open `https://<your-host>/creator5/`. Verify the displayed printer, fresh telemetry and camera before registering notifications. Check [recovery](RECOVERY.md) before importing history.

### Linux Compose

Run as the same non-root user who created the configuration.

```sh
export C5_UID=$(id -u) C5_GID=$(id -g)
docker compose --profile live up -d --build panel watch
docker compose --profile live ps
```

Add `energy` to the service list if using a meter. Stop the services with `docker compose --profile live stop panel watch energy`. Recreate containers after replacing mounted configuration files. The stock image omits OCR, QR and local slicing environments. Run backups on the host.

### Native Linux

Install PowerShell 7 (pwsh), FFmpeg and Python 3. Run `npm run doctor`. Start `npm start` and `npm run watch` in separate terminals. Use a process supervisor for persistent monitoring. Start the optional energy process separately.

### Optional phone notifications

Enter a dedicated public contact mailbox in setup or set the pushContact field in private.json and restart the panel and watcher. Web Push shares this contact with the push provider for VAPID identification. No private hostname is used as a fallback. With no contact configured, events remain in the dashboard. For upgrades, review existing subscriptions before enabling outbound push.

Select English or Swedish, then choose Enable and test in Alerts on each device. On iPhone, install the HTTPS dashboard on the Home Screen and open it there. Repeat enrollment to update a subscription's language after switching. Notifications show status and a short fixed instruction. Open the authenticated dashboard for details and images. See [Privacy](PRIVACY.md).

### Access and troubleshooting

A 403 usually means a mismatched hostname, login or origin. Check the proxy before changing the app. A 503 on status calls for checking LAN mode, credentials and pwsh. A missing movie calls for checking FFmpeg and available storage. Never post raw configuration, logs or camera frames.

Printer control starts disabled. Local records can still change. Only after attended validation and a backup, set the boolean `control` in private.json to true and restart the panel and MCP. Review the build plate, tool, spool and job in person before each start. If a command times out, check the device before doing anything else. To disable control again set it to false and restart. Never rely on monitoring for safety.

## Electricity and material

Run `npm run energy` with an optional Shelly Gen3 LAN IPv4 address and uppercase 12-digit MAC without separators. This adapter reads switch channel zero and checks identity on each response. It never switches the outlet. Set a fixed price in accounting currency per kWh or supply a local `run/tibber.json` file from your own tariff provider. Use Unix milliseconds for `at`, `from` and `until`. Replace the file atomically and refresh within 15 minutes.

```json
{"at":1800000000000,"rows":[{"from":1800000000000,"until":1800000900000,"price":1.25}]}
```

The example is synthetic. The meter delta is split by elapsed time across a quarter boundary. Electrical cost covers the detected print window. Filament is estimated from the slicer and the registered spool price. Missing rates or incomplete readings may prevent a total. A fixed price, if configured, is used as fallback.

## Optional model preparation

Provide your own locally licensed, validated OrcaSlicer settings as `c5-machine.json`, `c5-process.json` and `c5-filament.json`. The app expects an executable `orca-linux` in the project root that forwards arguments to OrcaSlicer 2.5.4. Install Python 3, then `python3 -m pip install --target c5lib numpy trimesh pillow defusedxml networkx`. The single-tool baseline uses PETG, tool zero, a 0.4 mm nozzle and textured PEI. For plate preparation, see [multi-tool checks](FEATURES.md). Slicing and remote starting have not been verified on other installations. Only use trusted models. Inspect the result in a slicer before printing.

## Cooldown notification

After a completed or cancelled job the watcher waits for two minutes of continuous readings. The advisory defaults are at most 40 °C at each nozzle and 35 °C at the bed and chamber, zero heater targets and inactive reported fans. Missing readings reset the timer. A new job or a six-hour timeout cancels monitoring. This is a temperature notification only. It cannot certify that the printer is ready to lose power.

## Optional local image import

On the Linux panel host create an isolated Python environment in the application folder. Tested with Python 3.12.

```sh
python3 -m venv ocr42
ocr42/bin/pip install --only-binary=:all: rapidocr-onnxruntime==1.4.4 pillow==13.0.0
```

The authenticated panel passes one image at a time to a local OCR process via stdin. The application does not persist the photo or raw OCR output. The scanner accepts JPEG, PNG and WebP up to 8 MiB after client resizing. Order recognition targets SEK product lines and may miss discounts, quantities, totals or products. Check all suggestions. Scanned temperatures are notes only.

Pending purchases are separate from stock. The paid total is allocated proportionally to line prices. On receipt a line is divided equally between the specified rolls, with remaining pennies assigned in order. Only the PETG preparation profile is enabled. Run npm test for synthetic parsing and isolated receipt tests.

## Roll assignments and database backups

Tap a nozzle on the overview or open Filament to record a physical roll change. The mapping is bookkeeping only. Once configured, single-tool PETG jobs must match M1 for the existing start workflow. QR codes link to the private panel and require the same access as the dashboard. Install the optional QR dependency with `ocr42/bin/pip install qrcode==8.2` alongside Pillow.

The user service assumes a Linux installation in `~/creator5`. Adapt the service path if necessary. Install the two creator5-backup unit files in the systemd user unit directory, reload systemd, run the service once and enable the timer. The script retains 28 verified SQLite snapshots in `~/.local/state/creator5-backups`. Treat them as private since they include notification subscription data. Images, print files and application configuration need separate backups. Keep an independent copy on another device for disaster recovery.

To test recovery, use c5-backup.py's restore_test with a snapshot and a new temporary database path. Never restore over a running database. Before any production restore, stop writers, preserve the original database and sidecars, and reconcile stale active jobs and device state offline.

## 4.4 Model workshop

Open Prints and try the sample block or select a trusted STL or 3MF. Drag to orbit and pinch to zoom. Change rotation, scale and position in the settings to change the actual print. The quality comparison slices temporary copies without creating a queue entry. Power cost uses the current electricity rate and historical average power when available.

Slicing to the queue saves a job for review. In job review, choose the layer view to inspect extrusion paths. Reprinting creates a separate copy of a verified archived job. Neither action starts the printer. For attended printing, keep pwsh available on the service PATH. Check the plate and loaded M1 PETG roll in person and confirm each start separately within 90 seconds. Check printer status before taking any action if a request times out.

## 4.5–4.7 Calibration, statistics and camera monitoring

In Filament, open profiles and calibration. Records include an optional job, rating, notes and photo stored in the local database. Select a tested PETG revision explicitly for future M1 workshop slices. Pressure advance is recorded only. Reset to defaults or select an older version to roll back. Existing G-code stays unchanged.

In History, open statistics and charts. Select the reporting time zone during setup. The panel retains curves for up to 100 jobs and reports missing measurements separately. Forecasts use the current rate at preparation time.

In Alerts, review local experimental anomaly warnings. A nearest-neighbour detector learns brightness and edges in 24 regions per job using existing time-lapse frames (up to 900). Three consecutive deviations may trigger an alert. Feedback is for evaluation. This cannot identify specific defects reliably or replace supervision. It never issues printer commands.

## 4.8–4.9 Start times and multi-tool preview

Open Prints. The electricity planner compares the current time and upcoming quarter boundaries for a job or custom duration. Supply your own private run/tibber.json with at in epoch milliseconds and rows of from, until (epoch milliseconds, 15 minutes apart) and price in accounting currency per kWh. Refresh at least every 15 minutes. Complete power curves provide relative load weights, otherwise the planner uses a measured average. It never schedules a start.

Multicolor preview accepts two to four tool slots. Use separate aligned STL or 3MF files per color, independent parts arranged side by side or virtual samples. Each input is treated as one color. Only PETG combinations receive slicer estimates. The last slot can be used for supports. Tower mass approximates extrusion on the prime tower. Other purge material is not measured separately. Mixed materials are geometry only. Exported 3MF contains colored geometry without machine code. Recheck all assignments, supports and compatibility in a slicer. See [5.1 PETG workflow](PRINTING.md) for local slicing and attended start.

## Optional second camera

Skip this section for a single camera. The simulator remains synthetic. Configure the live Linux panel during an idle maintenance window.

1. Use a trusted local publisher to capture a **new** JPEG about once a second. Write a temporary file in the same directory and atomically rename it to `run/secondary.jpg` under the application directory. In a container use the existing runtime mount at `/app/run`. Grant the panel read access. Keep the directory private. Never update the timestamp on an old frame.
2. Set `"secondaryCamera": true` in private.json. Keep credentials and camera URLs outside the panel. Restart the panel only when no job depends on it.
3. In Overview check both views, switch away and back, then interrupt the publisher. Confirm the second feed stops and the primary remains accessible. Resume capture and reopen the view. Repeat after locking the phone.
4. To disable, set the flag to false, restart when idle, stop the publisher and remove its last snapshot.

The panel samples approximately every 750 ms. It accepts regular files up to 3,000,000 bytes with JPEG start and end markers and a modification time no more than five seconds old or one second in the future. File age cannot establish capture time. The publisher must discard delayed or replayed images. No camera driver or automatic intervention is included.

## Updating the live dashboard to 15.1

Keep the previous version and a verified backup. No database migration or camera service installation is required. For a container, rebuild and replace it in an idle maintenance window. Open the dashboard again and check the version. Test with the secondary input disabled first. Enable the temporary comparison separately in each tab. Existing installations with one feed can still inspect the primary view.

For 13.6 update the panel, hub, replay parser and new support module together in that maintenance window. The running process must load the new server modules. Check one trial slice and one stored review before relying on the new fields. Restore the matching previous set if validation fails.

Update the hub and assets together in idle maintenance. With the full panel, verify the busy guard first using synthetic data, then check an idle trial without adding a job. A stale hub cannot supply a valid comparison.

The 13.7 camera pilot uses the existing optional second feed in the full dashboard. It requires no additional camera credentials, endpoint or database changes. Reload the panel and select Both. Starting or stopping a pilot never starts or stops a print.

## 13.9 container maintenance

The live target uses BuildKit and downloads a checksum-pinned PowerShell 7.6.11 archive for Linux amd64 or arm64. The demo does not need the shell. Use a supported PowerShell 7.6 LTS patch on a new standalone installation. Update only while the printer is idle. Save the previous application, configuration and data together. Verify the isolated checks in RELEASE.md before switching. Revert to the previous matched set if they fail.

## 14.0 update

Install the full matched source set, including c5-display.js and c5-reads.mjs. Use an idle maintenance window and retain the previous version. Restart the panel after the file changes and reload any open tabs. Check the overview, both configured cameras, history and queue before the next supervised job. No database or firmware change is required.

## 14.1 update

Use the matched 14.1 application files. The browser test dependencies in quality are for development and CI only. No change to printer firmware, camera services or the database is required. After the update, reload existing tabs and verify the version, language selection, saved jobs and history.

## 14.2 update

The new release tool runs offline from a source checkout with Node 24. Follow the [inventory procedure](RELEASE.md#release-inventories) before switching versions. No additional service, database migration or firmware change is required. Keep previous files, settings and a separate verified journal backup. Use the same distribution and line endings when comparing file bytes.

## 14.3 update

Refresh the dashboard and expand **Release checks** at the bottom of the page. A plain source checkout has no attached build report. Match your revision against the [CI summary](RELEASE.md#release-checks) before updating. Keep records of attended tests outside the application. This update needs no new runtime packages or data conversion.

## 14.6 update

Reload the live panel and open [job advice](FEATURES.md#finish-and-adhesion). Keep the deployed app and display bundles together. No new packages, database schema or printer commands are required. Older panels may display the compact score marker as text.

## 15.0 update

Refresh the app and display bundles together. No new dependencies, commands or migrations. Check [operator trials](FEATURES.md#operator-trials) in the live panel.

## 15.1 update

Install the matching source including c5-community.mjs. Restart the panel during an idle window. Verify Feedback and privacy at the bottom of the page. No receiver is needed. With no custom configuration the panel offers the [community receiver](https://alberiq-3d-counts.vercel.app/). No reports are sent until the owner opts in under Feedback and privacy. To remove the option set `"usageEndpoint": null` in private.json and restart. Turning the switch off before changing the configuration also clears existing consent.

### Optional receiver for operators

Use a separate host without printer or repository credentials. Copy collector151.mjs from source into a restricted directory, use Node 24 as an unprivileged user and run `node collector151.mjs serve` there. It binds to IPv4 loopback on port 18721 and creates daily.db. Keep the directory private. Expose only POST /v1/active behind HTTPS on the default port. Require a small body limit, rate limiting, timeouts and disabled access and request logging. Check provider logs and retention too. The receiver accepts only the exact documented version payload. Review the allowlist when upgrading. Never expose the dashboard or database.

Run `node collector151.mjs report` in the same directory to read the aggregate JSON locally. There is no network reporting endpoint for totals. Transfer the report privately if needed. Restrict backups and expire old copies. Publish a privacy policy before inviting users.

For a custom receiver, set usageEndpoint in private.json to the trusted receiver URL ending in /v1/active, without credentials, query or fragment. Restart the panel, check the destination, then opt in explicitly in the footer. The local preference applies to the installation. See [privacy](PRIVACY.md#optional-version-counts).
