# AlberiQ 3D Pro · Privacy and data flows

## What stays on the installation

The demo uses generated data. The live installation stores the printer address, serial and pairing code in credential.json. Private settings include the proxy hostname and owner, optional meter details and optional push contact. The browser receives display preferences and enabled features. It stores interface choices locally.

The journal can contain print names, material purchases, costs, notes, calibration photos, camera events, subscriptions and keys. Job files, videos, local backups and exports can identify a person or location. Keep all of these out of public repositories. A roll QR code can reveal the private panel URL. Review images and exported files before sharing. Label recognition runs locally. A saved calibration photo is separate from a label scan.

## What leaves the installation

- [Optional version counts and manual feedback](#optional-version-counts) are described below.

- Live printer and meter traffic crosses the local network. Use a trusted LAN and a dedicated host. Remote dashboard access depends on your private proxy and devices.
- Web Push is optional. The provider receives the dedicated contact address, subscription destination, timing and transport metadata. The encrypted notification payload uses fixed titles and instructions plus a timestamp. It omits free text, job names, spool names, temperatures and camera images. Anyone who can see lock-screen notifications might still learn printer status. Review the phone's preview settings.
- A connected MCP client can receive status, private records and images on request. Check where that client processes data. Calendar exports can sync with a calendar provider.
- Installing dependencies, pulling images and enabling external services may contact their providers. The app does not require public hosting.

## Operator controls

Leave pushContact blank for dashboard-only events. To remove an existing subscription, choose the disable option on that device before clearing settings. Back up sensitive data privately. To retire an installation, stop all services, remove subscriptions, revoke pairing as appropriate and review local copies, synced folders and backups separately.

## Release review

Use a fresh source checkout. Stage only reviewed files and run node c5-history-check.mjs from a full clone. Check author metadata and all file paths. Inspect the final source archive independently. Pattern checks cannot classify all personal information. Report accidental disclosures privately as described in [SECURITY.md](SECURITY.md).

## Data added through 13.4

Treat local model indexes, product revisions, supplies, inspection notes, calibration images, replay frames, idle readings and interrupted-job estimates as private. Removing a queue item preserves the underlying records. Check backups as well as the active journal when managing retention. Do not submit a real journal, customer file or camera frame in an issue. MCP clients can forward tool results to a provider. Review the [connection guide](MCP.md) before granting access.

The optional local publisher can leave a final JPEG in the runtime directory. Exclude it from backups and support bundles. Limit the field of view and remove identifying metadata at capture. The dashboard streams this second image to authorized viewers without adding it to the journal, detection pipeline or MCP output. Review any recording and retention on the source system separately.

## Temporary comparison and mobile checks

The comparison buffer is off by default. When enabled on an active run, the visible feeds can provide small thumbnails roughly every two seconds. Thumbnails, status samples and manual marks expire after about 90 seconds. Hiding or leaving the page or switching off the buffer clears them. Images already archived by the primary service retain their existing policy. A mobile check keeps elapsed time and click counts in tab memory until reset or reload. Saved physical assessments remain in private history. Keep personal information out of notes.

## 13.5 measurements

The support screen processes existing sliced paths locally. Optional removal and fit details become text in the existing private assessment only when added and saved. They follow its existing backup and retention rules.

## 13.6 trial data

Selected models go to the configured slicer using the existing trial workflow. Local analysis uses source and path digests, positions and existing job history. Keep metadata private. The comparison adds no telemetry or external service.

## Camera pilot in 13.7

On opt-in, the browser reduces already visible frames to brightness and edge statistics. It clears the sampling canvas after each measurement. The pilot opens no extra feeds, stores no frames, sends no notifications and writes no server records. Its optional local download includes relative times, quality totals, event categories, review labels and aggregate scores. Close the tab to discard the in-memory results. Existing independent camera recording and thumbnail settings still apply.

## Optional version counts

Reporting is off by default. The live panel suggests the [AlberIQ AB receiver](https://alberiq-3d-counts.vercel.app/). Opening the settings alone sends no report. The installation owner can disable the option or configure a separate trusted receiver. Read its policy and check the exact destination and payload under Feedback and privacy. Turning reporting on immediately attempts a post. Subsequent visits to the authenticated dashboard can trigger one attempt per installation per UTC day. The panel server sends only the JSON body `{"version":"15.7.0"}` with ordinary HTTP headers. There is no persistent identifier, printer address, job, camera or account field. The receiver and network intermediaries can see connection metadata including the server IP and time. A third party could retain that information.

Consent, destination, last attempted day and outcome stay in the local journal. The switch affects all browsers for that installation. Turn it off to prevent future attempts. A changed destination requires consent for that destination. A request already in flight can finish. Recheck consent after restoring backups.

The hosted service stores daily totals per version with a daily cleanup after 90 UTC dates. Its Stockholm function and private store are separate from all printer installations. Vercel processes connection metadata, including IP addresses. Its network and operational logs can involve other regions and retention periods. For throttling, each function instance uses an in-memory digest of the connection address with a fresh random key per active minute. The shared store holds a global minute counter. [Vercel privacy information](https://vercel.com/legal/privacy-policy).

The reference receiver retains daily counts by version for 90 UTC dates while running, purging on write, report and daily maintenance. It keeps no address log. Configure proxies and backups separately. A previous contribution cannot be identified for individual deletion. Totals can include fraudulent requests or restored installations and omit offline or declining users. Do not sum days as distinct installations.

Opening either issue link contacts GitHub. Posting is manual and public. Remove sensitive information and follow [SECURITY.md](SECURITY.md) for private disclosures.
