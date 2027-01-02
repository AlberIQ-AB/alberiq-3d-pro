# What's in the 15.7 community preview

This guide covers the public changes since 5.2. The simulator uses a separate interface with synthetic data. The live panel needs a private installation. Some advanced dialogs still contain Swedish labels.

## Find your next action

- **Before a print** open Prints → My jobs. Compare duration, material, file and layers. Use Create for import and Tools for preparation. Reopen earlier files from Prints. Use the magnifier or Ctrl/Cmd + K to search across jobs, history, rolls and tools.
- **During a print** follow the status bar back to Overview. Check a warning in Events. If a local second view is enabled, switch between views or display both. Check the physical plate when an image is stale or ambiguous.
- **After a print** filter History by assessment and search job names or notes. Record the observed result even for a completed job. Search material by color, type or slot and filter mounted, low or empty rolls.

The community build keeps power readings read-only. You supply any tariff or meter integration and the optional second image source. It ships without site credentials, private product data or a camera vendor account.

## Prepare a plate

| Area | How to use it | What to check |
| --- | --- | --- |
| Library and profiles | Search indexed models, mark favorites and save reusable process settings. Use a trusted local file when no catalog is available. | Recheck the file, plate, nozzle, spool and color after any change. Private catalog sync is excluded. |
| Plate planning | Compare orientations, layout, support and load direction. Inspect holes, contact patches and overhangs. | A wide brim can hide a tiny model footprint. Review the model and support separately. A fit estimate cannot certify strength. |
| Finish and strength | Compare a textured front, a fine top and ironing. Adjust shells, walls and infill. | Check orientation and lettering in the first layer. Use a coupon to judge touch and appearance separately. |
| Material and weight | Review material guidance. Compare extra infill with insert weight, labor and cost. | Advice about a material does not enable it for printing. Check physical fit and retention of any insert. |
| Color and waste | Compare tool order, tool changes, tower consumption and filament per tool. | Map the file's zero-based tool IDs to physical slots. T0 maps to M1 and T3 to M4, even if intermediate tools are unused. |

Local preparation requires an operator-provided slicer and trusted profiles. Use [the printing guide](PRINTING.md) and check the actual sliced paths. A mesh preview alone cannot show whether every small feature survives slicing.

## Inspect, queue and start

1. Compare layer paths and the G-code audit. Review first-layer speeds, wall and travel acceleration, cooling, bridges, retraction, supports, top layers and tool changes. The analysis describes planned moves. It cannot measure vibration, nozzle drag or adhesion.
2. Use **Save for later**, **Remove** or **Return to queue**. Removal changes the folder and preserves history. Prepared jobs do not start automatically. Queue edits reject stale revisions and jobs in the launch sequence.
3. Review previous outcomes, service reminders, stock reserve and slot assignments. Check free feed on every reel, especially after an interruption. Verify an empty, clean, flat, installed plate and stable, clean heads. Supervise the first layer and first tool change.
4. Printer control is disabled on setup. When explicitly enabled, the panel uses a short-lived check and repeats validation before start. Acknowledging a completed print is separate from rating the result. Inspect the machine before clearing the completion screen.

### Stock firmware 2.0.2

Request full leveling for the first job and whenever uncertain. An optional single repeat trial needs a logged leveled reference, a complete approved result, first-layer score 4 or 5 out of 5, a fresh uninterrupted monitoring session, the same firmware, plate and spool revision, and compatible tools. The previous job must have finished within two hours. Changes in file or tool count require verified 75 °C bed targets in both paths. The panel asks the operator to confirm nothing has moved.

A restart, stale telemetry or a missed observation can invalidate the reference. If probing was cancelled, do not approve it as a reference. A trial requires a new baseline before another trial. The app cannot verify the active mesh or select a smaller probing area on stock firmware. A light request reads back the result. An unconfirmed change requires inspection.

## Learn from the result

- **Calibration and A/B trials.** Use numbered coupons, plate and spool records, saved profiles, and side-by-side comparisons of files from a common source. Label parts immediately. Photograph in consistent light, assess first layer, surface, dimensions and fit, and record other variables that changed.
- **Monitoring.** Camera review, object regions, anomaly scores, historical replay and drift analysis support human review. They can miss failures and trigger false alerts. Simulation and Moonraker fixtures do not connect to alternate firmware.
- **History and service.** Record the physical outcome, a note and any corrective action. A completed progress bar cannot approve a part. Check maintenance reminders before reusing a profile.
- **Stock.** Interrupted jobs can be estimated through the end of the last observed layer when paths and material mapping verify. The estimate can overcount a partial layer. Weigh and reconcile when evidence is incomplete. Unknown prices remain unknown.
- **Energy.** With a dedicated meter, the panel can display the mean, range and count of 3–20 fresh cold idle samples. A light change, stale data or a busy printer breaks the series. No relay or shutdown timer is connected in this build.
- **Products and batches.** Start with an empty product library. Create versioned recipes from prepared plates, units, supplies, assembly and checks. Forecast quantities, time, material and costs, then compare actual outcomes. Keep assembly approval separate from plate completion.

See the [roadmap](ROADMAP.md) for experiments, limitations and the evidence required before a stable release.

## Follow a repeat print

1. **Find a saved job.** Open Prints → My jobs → Saved. Review a job with multiple tools. The first color change button jumps to the first transition in its tool timeline. A dash means the mapping is unknown. A layer preview cannot prove which nozzle is moving.
2. **Check the last attempt.** Under the summary, compare paths, source files and previous outcomes. A matching name alone is tentative. The dashboard keeps a previous issue visible even after a later success. Expand the details before checking the printer. Unrecorded settings are omitted. Use the existing G-code comparison for the full files.
3. **During the job** select Both if available. Expand Compare camera views and explicitly enable the temporary buffer. Mark now records a time for review. The event view can also match recent warnings. Camera samples come from images already displayed in this tab. The browser does not open a second stream for this feature.
4. **Read the timeline.** Each view shows the nearest same-run thumbnail, if available, with a signed offset from the event in seconds. Over three seconds counts as delayed. Beyond fifteen seconds the view has no match. Missing frames stay missing unless an existing primary archive image is identified. Layer and tool are reported or estimated from a nearby status sample within six seconds. Receipt time cannot establish capture time or confirm an empty plate.
5. **Record a physical result.** For a new assessment, separate what happened, a possible cause and the next action. The three fields share a 226-character budget. Earlier single-note reviews stay editable. Machine completion alone remains unrated.

## Five mobile tasks

Open Events → Mobile check or use search. Choose one task at a time, then return to the check. Open a saved job, show its first change, inspect a mounted roll, open a warning in the timeline and find an earlier assessment. Use sample records that support all five tasks. No print is required. A task records elapsed time and clicks in this tab. Count wrong taps and detours manually. Reset clears results. Repeat without guidance on phone and tablet, in both orientations, with the on-screen keyboard and after lock and wake.

## Compare supports

In the full panel, run a support A/B trial or compare sliced orientations for the same part. Keep material, scale and profile fixed when comparing a single change. Read each option's longest straight move section without nearby material, estimated support mass and access warning. A shorter unsupported section may require more cleanup. The ordering and selected option stay unchanged.

In job review expand the path analysis. Use its layer buttons to inspect the displayed X/Y location and Z height. Check both ends of a bridge and the path above the support. A warning about limited side access calls for a look from above and below. A nearby brim can mark a small pin.

After cooling, open the structured assessment and expand removal and fit. Enter only what you measured. Use **Add to observation**, check the text, then save the assessment. Both perpendicular diameters are required for a pin comparison. Their absolute difference is a screening measurement. Existing free-text assessments remain available as free text. See [the trial protocol](PRINTING.md#support-removal-trial).

## Compare split and shared plates

In the full dashboard open Prints, Create, New build plate. Add two to six rows. Choose the material slots, quality and rotations. Choose automatic supports for all trials if appropriate. With the printer idle, select **Compare split and shared**. Each row, including a duplicate, gets a centered trial. The final trial uses the complete layout. The selected files and positions remain editable. This operation never queues a job.

Read the last column as shared minus separate. Negative time means the shared slice is shorter. Footprint is model contact area, not plate occupancy. Waste follows the replay classification and includes supports, edge material and tower. The closest pair uses axis-aligned model rectangles. Review the head, support, brim, travel and tower separately. If a part comes loose, the displayed exposure is the sum of the other standalone estimates. This is a scenario, not a probability or a prediction of discarded material.

The panel prioritizes review over speed when checks are incomplete, stock is marginal, geometry raises concerns or relevant history needs review. The 10 mm unsupported section and 2 mm narrow footprint are screening thresholds. Inspect each flagged layer. Confirm the final slice and follow physical preflight independently.

## Camera pilot

In the full dashboard choose **Both → Start pilot**. This optional experiment runs in the foreground. Continue supervising the machine. A quiet screen cannot establish that the print is sound. A warning calls for inspection. Dismissing it only hides the notice.

1. Keep both camera views open. Allow at least five different frames per view for the initial reference. The panel samples every 1.5 seconds and shows camera quality separately. The comparison works independently of the temporary thumbnail option.
2. Open **Compare cameras**. When you physically observe tangled filament or a detached part, enter seconds since onset and mark the corresponding incident once. Include events the system missed. Undo the last mark if needed.
3. End the pilot. Only confirm full review if you observed the whole session, including quiet intervals. The table then shows the delay to the first matched alert, false alerts per elapsed session hour and missed incidents for each view and their combination. A blank delay means no match. Check usable time alongside rates. A camera with no usable frames can have zero false alerts and miss every incident.
4. Save the JSON report before reloading or replacing the session. Leaving the paired view ends sampling. Return to Both to review that session. A change of observed job, a long timer interruption or the eight-hour limit also ends the pilot.

### What the comparison measures

The browser samples the central region of each decoded image on a 128 × 96 grid. It tracks local changes in fine edges and pairs of brightening and darkening areas. A persistent change must overlap within the same view. Matching types in both views for two observations can trigger early inspection. Four observations in one view suffice on their own. Each strategy suppresses repeated alerts of the same kind for 60 seconds. A global exposure jump, a low-contrast view or a missing frame resets that view. Identical sampled luminance cannot add votes.

Scoring matches one alert per marked incident of the same type within 30 seconds from the mark, in chronological order. Unmatched alerts count as false only after full review. Each row uses the same session duration. Usable time sums intervals between consecutive usable samples. Exported durations and offsets are milliseconds. Event sources 0, 1 and 2 mean printer, second camera and agreement.

The sample clock measures arrival in this tab. The camera clocks and viewpoints are not calibrated. Simultaneous changes may have unrelated causes. Carriage motion, reflections, low contrast, occlusion, slow growth and objects outside the sampled area can mislead this pilot. Delayed or replayed video may appear current. Keep the existing safeguards and inspect the physical print.

## Source quality

13.8 preserves the camera pilot, moves translations into one dictionary and removes unused bindings. The development checks run separately from the dashboard. No printer action or configuration change is required.

## Release checks

13.9 checks tracked content and reachable Git history, pins the build actions and schedules dependency proposals. The live container uses PowerShell 7.6 LTS. No firmware, leveling, camera behavior or operator approvals change in this release.

## Display and read routes

In 14.0 the simulator and live panel share formatting for numbers, dates, currency and escaped labels. The overview computes connection status, job identity, current energy and navigation from a snapshot. On an error the next step opens events even if the device also reports ready. With no queue count the button omits the number. A stale connection hides the shortcut.

The panel serves the display helpers and view code together at the existing app.js URL. Refresh open tabs after updating. The server separates GET responses from the existing command handler. No additional device permissions are needed.

## Browser checks in 14.1

Language and navigation buttons have a minimum target height of 44 CSS pixels. If printer status becomes stale, the control group also leaves the keyboard focus order. A fresh status restores the applicable controls. Read-only mode still hides them. Camera freshness is independent of printer status.

The [release checks](RELEASE.md#browser-checks) exercise both languages, the simulator and synthetic live-panel data. Repeat the phone and tablet checks on actual devices before making any claim about iOS.

## Release comparison in 14.2

The [offline maintainer tool](RELEASE.md#release-inventories) compares two software inventories, identifies changed files, reports coverage differences and verifies a rollback in temporary storage. It never connects to a printer. An operator can distinguish an intentional local customization from an unexpected change by reviewing the differences against a trusted inventory.

## Release checks in 14.3

The dashboard footer shows whether a build report is attached. The offline workflow lists individual test outcomes in its job summary. Use the [private checklist](RELEASE.md#release-checks) to record attended results for one revision and run. The panel never sends those records to GitHub.

## Finish and adhesion

In the live queue open **Review job** and expand **Finish, adhesion and past results**. Choose appearance, touch, legibility or edges. Opening this section requests the existing read-only path review, region map and motion audit. The analysis can take a moment. Reopen to retry if an audit is unavailable.

- **14.4** shows a trial idea until physical evidence exists. Check fine paths in layer view. A gap-fill signal cannot identify lettering or reveal a missing stroke. Compare top speed, acceleration and line width with the model. For comparable slice estimates, prepare a second job from the same ordered source files. Deltas include all changes on the plate. A dash means unavailable.
- **14.5** ranks contact patches under 48 mm², narrower than 5 mm or with estimated whole-job height over four times their narrow dimension. Under 2 mm gets extra attention. These are screening thresholds. The original 0.25 mm map omits patches below 1 mm² and lists at most 100. A bounding box may cover separate pieces. Nearby brim, height and support access are estimates. Check isolated pins, open slots and the first unsupported layer manually.
- **14.6** adds optional 1–5 scores for touch, appearance and legibility to a physical history review. Edges use the existing measurement form. The compact Y146 marker shares the 240-character note limit. Older notes remain readable. Changing a rating changes the next review. Match identical paths or ordered sources, then require a path-bound approval, matching plate, roll IDs, tool slots and material. A partial or interrupted attempt with the same paths vetoes a recommendation. Unrated runs add no score. Mean scores of at least four with no individual score below three qualify. Check sample size, changed settings and physical nozzles before adopting a profile.

No recommendation writes a slicer profile, changes a print job or starts a printer. Ratings use the existing save action. Physical validation and privacy review remain in the [release checklist](RELEASE.md).

## Operator trials

### Watch a footprint

During an active job open both views, start the camera pilot and expand the part watch. Tap the same visible, completed base in each image inside the yellow border. The current layer is a lower bound for each manual reference. A local change in brightness or edge count in adjacent tiles can trigger a possible displacement. Four consecutive usable samples in one view or two in both can alert. The watch cannot distinguish a shifted part from local occlusion, camera movement or new geometry. Use clear references to start over. Never rely on this pilot for automatic protection.

Mark observed incidents. After stopping, review the entire session and compare with and without references. The first 600 sample times fit in memory (about 15 minutes). Longer sessions disable replay. No images are exported. The comparison uses the same detector, clock and labels for each view and the pair. A match must arrive within 30 seconds. Rates use elapsed hours including outages. Check usable time and exclude sparse time-lapses from performance claims. The pilot never pauses a job.

### Study startup and tool changes

Open the saved job's finish and adhesion review, then expand startup. The panel encloses layer-one displayed extrusion paths, bounding arcs by full circles. It clips three margins to a 256 mm bed and estimates grid counts using a hypothetical 7 × 7 grid with at least three points per axis. The result cannot establish reachable probe points, first-line coverage or time saved. The startup comparison uses reviewed matching paths and includes warmup. Active firmware mesh state remains unknown.

Inspect up to six tool transitions, heat waits and travel gaps from up to 100 audited swaps. M109 indicates a command, not actual waiting time. For a comparable tower the NoTower scenarios scale purge duration linearly from 0.05 g per swap. The remaining time budget subtracts two seconds of fan time per swap. Validate order, wiping, clearance, restart and color carryover separately. Leveling, tower generation, firmware and commands stay unchanged.

### Compare five goals

In the workshop select one to six parts with mounted PETG. Choose support settings before comparing. The assistant tries up to twelve server slices while idle. It keeps assignments, tries profiles where allowed, a quarter turn and packing for free layouts, an alternative input order for multiple colors and separate jobs. The slicer may normalize color order. Counts come from sliced paths. No arbitrary tool order is forced. Separate estimates omit extra setup and assume one continuous electricity window.

Only comparable results compete. Inspect rejected trials, risks, source assignments, rotations and positions. Gaps under 6 mm, incomplete coverage, review flags, constrained support removal and stock shortages exclude results. Premium prioritizes profile class. Balanced minimizes time relative to fastest plus mass relative to lightest, with penalties of 0.02 per change and 0.5 per risk type. Fast minimizes time. Economy minimizes material plus electricity now, and abstains if a candidate lacks a price. Conservative counts risk categories first, then changes with a five-point discount for splits. Ties prefer shorter jobs. Different goals can choose the same trial. Scores are heuristics.

Latest complete matching runs supply elapsed time, recorded material and metered energy when available. Elapsed time can include pauses. Recorded grams may be estimates. Recreate the preferred settings, re-slice and inspect the layers. Trials neither enqueue nor start jobs. Physical review and normal start checks still apply.

## Feedback and privacy

Open the footer to suggest a feature or report a bug. GitHub opens in a new tab. Your draft is public only if you submit it. The live panel can also show the optional reporting destination, payload and switch. The simulator never sends reports. See [privacy](PRIVACY.md#optional-version-counts).

## Review a queue before printing

In the live panel, open **Prints** and select a view. Time and mass sort the display only. Jobs with unknown estimates appear last. The review filter highlights placement, stock, first-layer adhesion and planned pauses. Return to queue order before changing priority.

**Material in full queue** uses prepared and transferred jobs in actual order, even while filtering. It excludes active jobs and does not reserve stock. Each spool must meet the largest cumulative consumption plus the reserve required at that start. Remaining mass subtracts estimated use only. Missing price or incomplete tool data leaves the total unknown. Open a job for its own estimate. Electricity and unrecorded waste are outside this calculation.

**Quality review** collects metadata and exact-path history when a job opens. For prepared or transferred jobs on an idle, connected panel, it requests the existing slice report automatically. Open the section to request it manually or retry. Narrow patches under 2 mm with a long side of at least 3 mm and moves of 10 mm or more without a nearby base are review cues. An incomplete report requires manual inspection. No result authorizes a start.

On reconnect, wait for a fresh printer status. Use **Reconnect camera** on the affected view. Paused cameras stay paused. **Health and access** in the footer shows sample ages, browser transport, configured control permission and camera reception. Sample age uses the panel clock. A camera frame or a recent status does not establish a safe or successful print.
