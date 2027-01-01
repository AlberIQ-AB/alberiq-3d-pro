# AlberiQ 3D Pro

> **15.1.0 community preview · Source available.** Start with the simulator. The clean-install hardware and iOS checks in [the roadmap](ROADMAP.md) are still pending. Supervise every physical print.

**Free for individuals, schools and nonprofit associations.** Use the app privately, for school activities or for a nonprofit association’s own nonprofit work. Commercial use and unrelated business operations are excluded. See the [community license](LICENSE).

Monitor a Flashforge Creator 5 Pro from a phone, track filament across four tools and see what each print costs. Run the dashboard on your own Linux host or try the simulator on a laptop. This independent community project is neither affiliated with nor endorsed by Flashforge.

![Illustration of the simulator with a PETG lamp and four nozzle temperatures](demo.svg)

**New to MCP?** [Try a read-only assistant](MCP.md) with a simulated printer. No printer pairing or cloud endpoint is required for the local example.

[Review release checks](RELEASE.md#release-checks) · [Compare versions and rehearse rollback](RELEASE.md#release-inventories) · [Architecture and checks](FEATURES.md#display-and-read-routes) · [Explore 14.6](FEATURES.md) · [Development roadmap](ROADMAP.md) · [Beginner installation](INSTALL.md)

**Live panel in 15.1.** [Feedback and optional version counts](PRIVACY.md#optional-version-counts) are available at the bottom of the dashboard. Reporting starts off. The panel suggests the [community receiver](https://alberiq-3d-counts.vercel.app/). It only sends after explicit consent. [Compare five goals, study startup and replay local camera evidence](FEATURES.md#operator-trials). [Compare finishes, inspect adhesion and learn from physical ratings](FEATURES.md#finish-and-adhesion). [Compare camera alerts in the same session](FEATURES.md#camera-pilot). [Compare separate runs with a shared plate](FEATURES.md#compare-split-and-shared-plates). [Compare supports and record fit after cooling](FEATURES.md#compare-supports). [Check a first color change, compare two views and review previous attempts](FEATURES.md#follow-a-repeat-print). Open My jobs to review a file, use Ctrl/Cmd + K to find a roll or a past result, and return to the print from the status bar. [A second local view](INSTALL.md#optional-second-camera) is available if you provide fresh snapshots. See the [milestones through 15.0](ROADMAP.md#plan-through-150) for what still needs testing.

## Try a print without a printer

From this directory, run `docker compose up --build demo`. Open [the local simulator](http://127.0.0.1:18716/creator5/). Choose **Simulate alert**, review the example and switch languages with **Svenska**. Stop with `docker compose stop demo`.

Prefer Node.js 24? Run `npm ci --ignore-scripts`, then `npm run demo`. The same URL works. Use one method at a time. All demo frames, jobs and meter samples are synthetic. Printer commands are disabled. In **Reprint check**, compare a first-layer score of 5/5, a score of 3/5 and a monitoring gap. Only the first example offers an optional trial.

[Animated quick start](quickstart.svg) · [Install and configure](INSTALL.md) · [MCP and architecture](API.md) · [Backup and recovery](RECOVERY.md)

## What you can do

| Task | Where to start | Limits |
| --- | --- | --- |
| Watch a print | Overview, Alerts | Experimental alerts need human review |
| Track rolls and cost | Filament, History | Slicer mass is an estimate. Meter and tariff data are optional |
| Compare start times | Prints | Suggestions only |
| Review models | Prints | Local slicer required for toolpaths. [2–4 tool PETG guide](PRINTING.md) · export is geometry only |
| Organize jobs | Prints → queue | Save, remove and restore jobs. No automatic starts |
| Compare quality | History and physical trials | Rate the first layer separately from the overall result |
| Plan production | Product library | Create your own recipes. Sample customer files are excluded |
| Ask an assistant | Local MCP over stdio | Printer control is off by default |

English is the default with Swedish available. Some advanced dialogs still use Swedish. The setup wizard follows the language selector. Choose the dashboard language before enrolling a device for notifications. Measurements use metric units. A currency setting labels values without exchanging currencies.

## Development

Use a fresh checkout with Node.js 24, separate from a running installation. Run `npm ci --ignore-scripts`, `npm run rights`, `npm test` and `npm run doctor -- --demo`. Tests may write a local journal. On Linux run `python3 -I -B c5-recovery-test.py`. Stage only reviewed source files and run `node review.mjs`.

[Contribute](CONTRIBUTING.md) · [Privacy](PRIVACY.md) · [Security](SECURITY.md) · [Roadmap](ROADMAP.md) · [Changes](CHANGELOG.md) · [Release checklist](RELEASE.md)

Copyright 2026 AlberIQ AB. See the [AlberiQ 3D Pro Community License](LICENSE). See [NOTICE](NOTICE) and [third-party software](THIRD_PARTY.md).
