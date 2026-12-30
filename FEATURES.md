# What's in the 13.1 community preview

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
