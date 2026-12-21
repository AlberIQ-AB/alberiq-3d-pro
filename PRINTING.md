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
