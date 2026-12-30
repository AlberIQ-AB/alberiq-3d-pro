# 13.4 · Before a hardware trial

Read the [operator workflow](FEATURES.md) for stock firmware 2.0.2, tool mapping, previous failures and the full-leveling baseline. Earlier examples below describe individual workflows. Verify actual slot IDs, including noncontiguous slots. Use trusted local presets and supervise the first layer and tool change.

# Saved profiles

Use History → Save profile on a completed, archived PETG job. The app verifies the local toolpath and extracts supported settings. Calibration probes, missing files and unsupported values are excluded. This does not save model geometry, part assignments or start instructions.

Manage stars in History → Saved profiles. The most recently starred matching profile is selected when you open the relevant workshop. For multicolor work choose the intended number of tools. The same spool IDs, material, color and diameter must be mounted. Settings follow a spool when slots are swapped. Choose manually to override. Review placement, supports and tower clearance on every new model. A selected profile never starts a job.

# 5.2 · Calibration assistant

Open Filament → Calibration assistant on a configured live panel. Previews never start the machine. Select only settings compatible with your filament. Check nozzle assignments and the plate in person before each print.

- The M1 PETG tower uses two posts on a shared foot, a 75 °C bed, and three stages from bottom to top. Layers 1–35 use 240 °C, 36–65 use 238 °C and 66–95 use 235 °C. Only use it with material rated for the entire range. Skip the first few lines after each change when comparing stringing and layer bonding. The app verifies the sequence in the slicer output. The tower uses its own baseline, independent of the approved M1 profile.
- For M1 through M2, M3 or M4, compare one plate per value. The leftmost sample corresponds to M1. Use 235, 238 or 240 °C, volumetric limits from 5 to 9 mm³/s or extrusion multipliers from 0.94 to 1.02. Other roll values come from Standard. First layer is 240 °C and bed 75 °C. The speed probe requests 125 mm/s on long paths with cooling slowdown disabled. The displayed peak is computed from commanded extrusion and feed on straight runs longer than 20 mm. Real output may differ with acceleration, flow and machine limits. Stop at feed problems and retain margin below the first defective sample.
- Select a spool in Profiles and calibration, add a result and choose the matching completed job. For a tower, enter the temperature of the best stage. Photograph the surface in side light. The local crop checks exposure and contrast. You rate the surface and identify defects. Compare up to six recent photos. Time covers the job and material cost covers the spool. Confirm the winning settings separately for each preset. Shared bed, first layer and PA stay unchanged.
- Under Multicolor, compare the regular tower with a 36 mm trial on the same model. Shorter width can require more depth. If the trial fails the preview checks, the app retries the usual width. Check placement and stability. Saving material is not guaranteed.

# 5.1 · Color and surface quality

In Prints, open Multicolor. Select consecutive positions starting at M1. Match the physical spools in Filament. Use aligned solid parts, separate files or a 3MF assembly with tool assignments. Painted faces and machine-code-only files are unsupported. Preview the model and change a part's selection under the image to swap two assignments. The app slices again. Check both the layer view and the file-to-printer colors before confirming. The export contains geometry only.

The local workflow needs the operator's own compatible slicer, profiles, four 0.4 mm heads, textured PEI plate and two to four mounted 1.75 mm PETG spools. Other materials are for visual review. Start requires enabled control, verified local output, sufficient stock and an attended confirmation. Never assume a successful preview validates physical loading. The original 0.20 mm option preserves the earlier settings. New presets are experiments.

| Preset | Layer mm | Outer / top / small mm/s | Outer / top mm/s² | Walls / top layers |
|---|---:|---|---|---|
| Quick | 0.24 | 60 / 40 / 20 | 2000 / 1000 | 2 / 4 |
| Standard | 0.20 | 45 / 30 / 20 | 2000 / 1000 | 3 / 5 |
| Premium | 0.10 | 30 / 20 / 15 | 1500 / 800 | 3 / 6 |

The presets start with a 0.20 mm first layer, 15% infill, 75 °C bed, 240 °C first layer and 240 °C thereafter (235 °C for Premium). Start with a 5 mm [equivalent small-perimeter radius](https://github.com/OrcaSlicer/OrcaSlicer/wiki/speed_settings_other_layers_speed). This affects outlines. A raised spot at the end of solid fill can have another cause. Inspect paths before adjusting a seam. The tower is enabled, ironing and slicer PA are disabled. Keep the 55 mm tower clear of the model and check the preview. The slicer can reject a plate if the tower extends outside the bed.

Save process values per preset and temperature, extrusion multiplier, maximum volumetric flow and fan ceiling per preset and spool. Shared bed and motion values apply to the whole plate. Values are used for subsequent multicolor slicing. Existing paths remain unchanged. The separate M1 workshop keeps its own profiles. Start at 0.98 flow and 7 mm³/s. These are conservative test choices, not measured limits.

## A reproducible test

1. Check the nozzle size and assignments. Clean the plate and nozzle tips according to the printer manual. [Flashforge filament guide](https://wiki.flashforge.com/en/creator-series/creator-5-series/filament_usage_guide) discusses moisture and stringing. For this [Inslogic PETG 2.0 pack](https://store.inslogic3d.com/products/petg-2-0-filament?variant=48476238676226), the supplier gives 50 °C for four hours of drying and a 70–80 °C bed. Follow the actual spool label and dryer limits.
2. Keep the same geometry, material, plate position, speed and cooling. Compare Premium at 240 and 235 °C after layer one. These slow top passes are below the supplier's 50–100 mm/s band for 230–240 °C. Higher-speed guidance does not establish optimal settings for small details. The panel limits temperatures to 235–245 °C.
3. Check [automatic PA support](https://www.flashforge.com/products/flashforge-creator-5-pro) on the device. Its use is not inferred from a job. Avoid overlapping manual compensation. Use [Orca flow samples](https://github.com/OrcaSlicer/OrcaSlicer/wiki/flow_ratio_calib) on each spool. Choose a smooth joined surface without ridges or gaps. Record the result. Inspect [pressure advance](https://github.com/OrcaSlicer/OrcaSlicer/wiki/material_flow_ratio_and_pressure_advance) for corner defects. Compare the 70% fan ceiling with the supplier's 100% in a separate test, checking strength as well as appearance.
4. If colors are displaced, check nozzle offsets. For vertical banding check vibration and VFA options in [printer calibration](https://wiki.flashforge.com/en/creator-series/creator-5-series/manual/cal_printer). Keep the [prime tower](https://wiki.flashforge.com/en/creator-series/creator-5-series/faq_c5p). Tower mass is an estimate based on positive extrusion moves marked Prime tower, 1.75 mm filament and density 1.27 g/cm³. It is included in total grams. The remaining change count is inferred from planned transitions and the reported layer and slot.

## Evidence and limits

[Notebookcheck](https://www.notebookcheck.net/Four-print-heads-less-waste-Creator-5-Pro-tested.1364964.0.html) found tradeoffs at fine transitions when reducing speed and layer height in PLA. [Anton Månsson](https://www.antonmansson.com/3d-printing-blog/flashforge-creator-5-breakdown) measured tower consumption in a long multicolor test. [Owner discussions on priming](https://www.reddit.com/r/FlashForge/comments/1vdv0qp/c5_pro_startup_wtf/) and [profile checks](https://www.reddit.com/r/FlashForge/comments/1xxpyp7/any_advice_with_creator_5_pro_print_quality_issues/) suggest diagnostic checks. These reports do not validate this PETG preset. Compare one variable at a time and repeat the winning sample before a long print.

## Check a mixed plate

Inspect each first-layer footprint, especially small pins. Compare removable tabs with a continuous brim and measure roundness after removal. Review long unsupported runs at the actual layer and verify that support can be extracted from slots. A successful short clamp sample does not establish full-length strength. Compare separate plates if a loose part could spoil the batch.

Check the live scene after clearing the bed. If two views disagree or a previous job is still visible, inspect the plate in person. Record the outcome, possible cause and next change separately. Do not score a print from the completion flag alone.

## Before repeating a job

Review the previous physical assessment, any recorded interruption and the available setting differences. Verify model identity for name matches. Check the planned first transition against actual installed tools. Inspect the bed and feed paths in person, especially after a jam or failed print. A time-aligned thumbnail is advisory. Default leveling and launch requirements still apply.

## Support removal trial

Compare two slices before spending material. A short coupon only tests that coupon. Review a full-length part separately. Use the same part, orientation, material and quality for a support comparison. For an orientation comparison keep support settings fixed and record any other changes.

1. Inspect the longest marked spans, narrow bases and paths to the support. Check the first layer and tool clearance independently. Preserve physical preflight.
2. After cooling note removal by hand, tools needed, damage or stuck material. Check the slot width and fit against its intended mate. Measure the pin across two perpendicular directions at the same height and note damage at the brim.
3. Save observations separately from explanations and changes. Two diameters do not certify roundness. A good fit does not qualify a load-bearing part.

## Small pins with end tabs

The first-layer review checks small elongated footprints for wide ends joined to a narrow body by two thin links. A pad may stay attached when the pin itself comes loose. Inspect the first two layers, count the lines connecting each pad and check how much of the pin touches the bed. A large total contact area across the plate can hide this risk.

The check uses a quarter-millimetre raster and projected widths. It looks for two links roughly 1 mm wide or less in a limited range of shapes. It cannot certify strength, resolve every angle or identify the cause of an earlier failure. Compare a separate test with removable short-end tabs before repeating a large mixed plate. Check roundness and fit after cooling.

## Shared plate acceptance

Inspect both standalone and shared layers, especially paths between objects. A 6 mm layout gap is the placement rule for model bounds. It cannot certify toolhead clearance. For a controlled trial record the actual time including startup, bed changes, removal and pauses. Weigh discarded material separately and compare outcomes on every part. Do not treat an interrupted run as a completed timing reference.
