# AlberiQ 3D Pro roadmap

The goal is to make good prints repeatable on a stock Creator 5 Pro. We want an operator to see what changed, what evidence supports a setting and what still needs checking by hand.

**Current source · 15.7.0 community preview**
[Feature guide](FEATURES.md) · [Install](INSTALL.md) · [MCP guide](MCP.md) · [Release gates](RELEASE.md)

## Available for evaluation

- A simulator with synthetic telemetry, alerts, energy and reprint decisions. Local MCP can read synthetic status, history and a camera frame.
- Model and profile libraries, queue folders, material tracking, plate planning, slicer analysis, calibration coupons and physical A/B records.
- Operator reviews linked to print files, advisory camera checks, batch planning, cost comparisons and read-only idle power trends.
- Stock firmware 2.0.2 checks for tool mapping, a recorded first layer and an uninterrupted observation period. Full leveling stays selected by default.

The public build excludes private catalogs, site-specific integrations, outlet controls and slicer profiles. Offline tests cover selected decisions. They cannot establish adhesion, mechanical strength, actual energy savings or firmware behavior on another machine.

## Plan through 15.0

**13.2–15.0 are implemented for evaluation.** The [live workflow](FEATURES.md#follow-a-repeat-print) builds on the 13.1 dashboard. Synthetic mobile and desktop tests cover navigation, pairing and earlier assessments. Physical acceptance remains open. The [support screen](FEATURES.md#compare-supports) has offline coverage. The [shared plate comparison](FEATURES.md#compare-split-and-shared-plates) is available for evaluation. The [camera pilot](FEATURES.md#camera-pilot) has synthetic coverage. Physical validation of paired footage remains open. 13.8 adds source quality checks. 13.9 adds pinned automation, full-history review and a PowerShell LTS build. 14.0 separates read routes from commands and shares formatting between the simulator and live panel. 14.1 runs Chromium and WebKit against synthetic data on desktop, phone and tablet layouts. 14.2 provides [release inventories and isolated rollback drills](RELEASE.md#release-inventories). 14.3 adds a [per-build report and private operator review](RELEASE.md#release-checks). 14.4–14.6 add [job-specific advice](FEATURES.md#finish-and-adhesion). Repository settings and deployed versions are verified separately. 14.7–15.0 provide [operator tools](FEATURES.md#operator-trials). Camera accuracy and physical qualification remain open.

| Stage | Available | Still to validate |
| --- | --- | --- |
| 13.2 | Five timed tasks, first change shortcut, visual viewport handling | Independent runs in Safari on actual iPhone and iPad, keyboard and wake, wrong taps and detours |
| 13.3 | Optional in-tab comparison of two visible feeds, manual marks, recent warnings, delays and missing frames | Replay good and failed runs with real paired views. Check clock drift and blocked cameras before discussing alarms |
| 13.4 | Prior assessment, interrupted job, available setting differences and structured notes | Confirm against attended repeats and physical outcomes. Preserve human approval |
| 13.5 | Sliced spans, support access in four directions, thin footprints and cooled measurements | Compare actual removal, slot fit and pin diameters on matched parts before making a recommendation |
| 13.6 | Split and shared trials, closest pair, exposure, spool margin and recorded times | Compare attended physical runs including setup, cleanup and actual losses. Check head and accessory clearance by hand |
| 13.7 | Compare two independent camera signals with a combined alert. Track coverage, first hit, misses and false alerts per session hour. | Label real incidents independently and include normal work, lighting changes, blocked views, camera delay and different materials. Keep intervention manual. |

### Acceptance criteria and upcoming work

| Version | Operator benefit | Evidence to collect |
| --- | --- | --- |
| 13.2 | Use Safari on iPhone and iPad without guidance | Time five tasks on each device. Find a saved job, the first color change, the correct roll, a warning and a previous review. Record wrong taps and detours. Check both orientations, keyboard, tab changes and wake from lock. |
| 13.3 | Reconstruct an event from two views | Align time, layer, tool and available frames. Label missing and delayed frames. Replay good and failed jobs before considering alerts. No automatic pause. |
| 13.4 | Review the previous attempt before start | Show related reviews and setting changes for a successful repeat and an interrupted job. Separate observation, hypothesis and action. Preserve all physical checks and approval. |
| 13.5 | Detect support and removal problems automatically | Compare orientations, unsupported paths, tool access and trapped supports. Measure removal effort and fit on a slot and a small pin after cooling. |
| 13.6 | Decide which parts can share a plate | Compare separate and combined slices for footprint, collision clearance, tool changes, time, mass, waste and failure exposure. Explain exclusions and verify estimates against completed jobs. |
| 13.7 | Spot tangles and detachment using both cameras | Measure time to first useful alert, false alarms per hour and missed incidents against each camera alone. Include blocked and stale views. Keep intervention manual in the pilot. |
| 13.8 | Source cleanup and regression checks | Verify the live and demo views in both languages and reject duplicate translations in CI. |
| 13.9 | Full Git history checks, pinned actions, scheduled dependency reviews and PowerShell 7.6 LTS | Confirm required checks and private reporting. Review the shell release digests manually with every update. |
| 14.0 | Separate GET routes, status calculations and display formatting with regression tests | Verify mobile views against an attended session. Keep physical authorization separate. |
| 14.1 | UI regression coverage | Automated checks cover language changes, primary touch targets, history, saved jobs, a stalled camera and disconnected controls. Repeat on physical iOS devices with screen lock, rotation and the keyboard. |
| 14.2 | Release traceability | Compare version labels and byte digests for the public application or a nine-file panel subset. Rehearse rollback on copies. Validate service recovery separately during idle maintenance. |
| 14.3 | Repeatable release gates | Each completed test job records the checked revision, inventory digest and outcomes. Operator acceptance stays pending until independently reviewed. |
| 14.4 | Compare finishes | Compare plate-facing details, a fine top and ironing. Inspect top motion and line width. Rate touch, appearance, legibility and edges separately. Use whole-job differences from actual slices. |
| 14.5 | Protect small parts | Rank contact patches, check local brim reach, thin ends, bridges and removal access. Validate with pin fit and a cooled sample. |
| 14.6 | Learn from reviewed prints | Rank comparable profiles by physical scores and show conflicting evidence. Keep changes under operator control. |
| 14.7 · pilot | Two-camera review | Watch a marked footprint from the reported layer. Replay local evidence against reviewed labels. Validate paired footage, occlusion, false alarms, delays and missed parts. Manual pause only. |
| 14.8 · offline | Startup and tool changes | Compare probing envelopes, prior startup times, heat waits, restart paths, wiping and purge break-even. Retain normal leveling and towers. Hardware support and contamination tests remain open. |
| 14.9 · preview | Optimize a plate | Trial packing, rotations, color input order and separate plates. Compare time, waste, tool changes, interval electricity estimates, history and risk flags. Actual tool sequencing stays with the slicer. |
| 15.0 · preview | Print assistant | Compare Premium, Balanced, Fast, Economy and Conservative goals using successful trial slices. Review the chosen setup and run the existing start checks. Verify predicted results against physical prints. |

## Qualification gates for the public build

| Priority | Work | Evidence required to close |
| --- | --- | --- |
| 1 | Repeat setup with a second operator on a clean Linux host | Install from the public tree, confirm owner-only access, demonstrate control disabled, recover a backup in isolation and record exact software versions |
| 2 | Establish a stock firmware reference | Attend a single-tool PETG baseline and then two-, three- and four-tool jobs. Check the physical spool, color and first change, pause and recovery, cooling, actual mass and tool mapping |
| 3 | Verify leveling decisions | Log heating, homing, probing and time to first extrusion separately. Compare the same file with a fresh level and one eligible repeat. Score both first layers, record any aborted probe, and confirm a gap, restart or changed plate requires a new baseline |
| 4 | Confirm the mobile workflow | Test installed iPhone and iPad views in both orientations, permission prompts, video dismissal, reconnects and expired status. Finish English coverage for advanced dialogs and error messages |
| 5 | Verify energy and material | Compare a dedicated meter with the job ledger. Compare cold idle with the lamp on and off. Weigh a completed part, tower, waste and an interrupted job separately. Keep missing costs visible |

**First experiment** · use one known file, an unchanged plate and the same dry spool. Record first-layer quality even when the printer reports completion. Skip the optional repeat if any condition is unclear. Never cancel probing to simulate an eligible repeat.

## Quality and waste experiments

- **Surface finish.** Pair plain and ironed regions on the same coupon. Record visibility under diffuse and grazing light separately from touch, legibility, edge sharpness and time. Test small lettering face up and plate down.
- **Support and fit.** Compare orientation, bridge length, support interface and removal effort. Gauge holes, clearances and clip fatigue after cooling. Check each contact island separately on mixed plates.
- **Materials.** Validate one spool, tool, nozzle and plate combination at a time. Start with PETG color variants and transparent PETG. Run separate feed, flow, adhesion and durability studies before enabling flexible TPU 95A or other materials in a print path.
- **Camera review.** Replay saved incidents and successful controls. Measure first useful warning, false alarms per hour and missed failures under changing light and occlusion. Keep the operator in charge of pausing.
- **Planning.** Compare alternate color order, grouping, object placement and purge mass with actual time and waste. Extend generic part packing, revision history, cost reconciliation and independently supplied tariff feeds.
- **Assistant integration.** Evaluate a least-privilege read-only MCP service with authenticated access, per-tool permissions, redacted logs and revocation tests. Keep camera access optional.

## Research · no delivery commitment

| Topic | Question and boundary |
| --- | --- |
| Adaptive probing | Can the actual probed area be verified for every printed footprint, including brim, support and tower? Compare offline plans with full leveling. A skip request does not prove reuse of a bed mesh. |
| NoTower and nozzle wiping | Can verified wiping and priming prevent ooze and poor restarts? Measure contamination, first extrusion after each tool change, mass and failures before considering a guarded experiment. Keep the tower by default. |
| OpenCreator and Moonraker | Maintain isolated fixtures for tool identity, stale responses, door state and recovery. Evaluate a separate read-only adapter before any hardware trial. No firmware installer or automatic migration. |
| Power management | Validate idle ranges across firmware, devices and lamp states. Require independent confirmation of shutdown behavior before considering any power action. Never learn a higher cutoff automatically. |

## How to help

Use the repository's idea template. Include a reproducible synthetic case, expected result and observed result. Remove device identifiers, customer models, real camera frames and credentials. Before stable tagging, review licensing, support ownership, private vulnerability reporting, release artifact checksums and rollback with the [maintainer checklist](RELEASE.md).

## 15.1 · Community feedback

The preview adds feedback links and a self-hosted, opt-in daily version count. GitHub visitor and clone history belongs in the maintainer's private dashboard. The distributed app needs no GitHub credentials. A clone can be automated and a daily report cannot establish an installation count.

The optional [shared collector](https://alberiq-3d-counts.vercel.app/) is live on Vercel. It enforces rate limits inside the function. Monitor cost, provider logs and daily expiry. Review edge rate limiting separately. Recheck consent after an endpoint change. Keep the hardware, recovery and browser qualification gates open until independently verified.

## 15.2 · Mobile reconnect

The panel marks printer status as stale when it goes into the background or loses the network. Printer controls stay inactive until a fresh status arrives. Earlier requests cannot overwrite the new printer state or job overview after a reconnect. The camera view waits for a new frame after returning from the background.

Synthetic phone and tablet tests cover rotation, history restoration, app switching, network recovery and delayed replies. Complete qualification step 4 on installed iPhone and iPad views before marking physical acceptance complete. Check both cameras and the paused state with a supervised printer.

## 15.3–15.7 · Implemented for evaluation

| Version | Available in the live panel code | Acceptance still required |
| --- | --- | --- |
| 15.3 | Separate camera reconnect controls and discarded old frames | Switch networks with two physical feeds and test pause |
| 15.4 | Queue views by time, mass and review flags | Confirm priority and folder changes on real job sets |
| 15.5 | Automatic review of metadata and saved slice paths for idle queued jobs | Check warnings against printed pins and prior failures |
| 15.6 | Queue and job estimates by spool, price and running reserve | Reconcile with weighed material and recorded waste |
| 15.7 | Local diagnostics, browser privacy headers and expanded Actions tests | Review collector compatibility, opt-in and recovery before rollout |

The [operator guide](FEATURES.md#review-a-queue-before-printing) explains the limits. A passing workflow covers synthetic scenarios. It cannot certify physical print quality, access control in a particular installation, or the outcome of an actual deployment.

### Next qualification steps

1. Review the Windows and Linux runs for the exact revision and verify the private installation inventory separately.
2. Confirm opt-in counts for old and new clients using an isolated receiver. Inspect logged edge traffic before considering enforcement.
3. When an operator is present, exercise both cameras on installed mobile browsers, compare one queue forecast with actual consumption, and record the result. Keep full leveling and all physical start checks in place.
