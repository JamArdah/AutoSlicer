# Filament colors and nozzle assignments

AutoSlicer supports single or multiple filament colors on single or multiple physical nozzles. Printer and filament presets remain unchanged; optimization can change process settings only. The current workflow prepares one plate and an unsliced Orca project.

## Use

1. Connect your installed Orca setup and select the printer, process and bed.
2. Import an STL or single-plate Orca 3MF.
3. In **Orca setup → Project colors and nozzles**, choose each numbered slot's local filament profile, color and nozzle. **Use current Orca filaments** imports the numbered preset choices and colors from your current Orca configuration. Duplicate filament profiles are allowed for different colors.
4. Assign unpainted parts to slots. Existing painting keeps its slot indices and triangle ordering. A single STL has one part; adding colors does not invent printable colored regions.
5. Wait for the project slot readiness message, confirm orientation and export. Save Project separately for editable work, including the palette and assignments.
6. Review, slice and print in Orca. Automatic filament switching depends on the existing printer preset; manual switching must be configured in Orca. Review flushing, wipe tower, material suitability and physical bed exclusions there.

## Mapping and preservation

- Part/paint/height assignments reference 1-based logical filament slots. Project and plate filament maps reference 1-based nozzles. Physical nozzle maps use Orca's separate 0-based convention. Physical printer arrays retain their size even with one selected color.
- Missing filament fields are completed only with defaults exported by the installed Orca. Multi-nozzle projects also require populated `extruder_type`, `nozzle_volume_type`, `nozzle_flush_dataset` and printable-height arrays. Defaults are serialized per nozzle without editing presets. Unknown unequal scalar/list structures fail instead of borrowing another material's values.
- Orca exports defaults using an isolated AutoSlicer-owned temporary datadir, without loading a model, slicing or printer commands. Original resolved filament values, completed defaults and project adjustments are distinguished in the export sidecar/report.
- No stale source flushing matrix is reused for another palette. Orca supplies its defaults on opening; custom flushing calibration must be reviewed/restored there.
- Multi-part production-extension 3MFs use file-scoped object IDs. Parts and painting remain separate on export; component transforms, model units and placement are converted to millimeters. Supported color-by-height ranges retain their values and object order. Unsupported source settings are never silently treated as successfully preserved.
- Profiles must be compatible with the assigned nozzle and common bed. The process must fit the selected nozzle limits; registry printer-ratio changes are checked against every physical nozzle. Filament/nozzle/mapping changes invalidate earlier recommendation and export state.

## Verified on 2026-10-04

Orca 2.4.2 hidden info/unsliced re-export succeeds for actual UI downloads using the local P1S and U1 presets: one color/one nozzle; two colors/one nozzle; one color/four nozzles assigned to nozzle 3; two colors/four nozzles assigned to nozzles 1 and 2. Separate generated cases confirm identical palette, profile identities, material temperatures, nozzle arrays, plate mappings and painted triangle tokens after Orca's re-export. A four-slot U1 height-range case preserves range heights and filament/layer-height options.

35 Node regressions and two Rust storage tests pass. Headless Edge verifies all four UI exports, palette import, color changes, printer switching, blocking duplicate used nozzle assignments, painted-slot deletion protection, portable palette save/reopen and primary-preset synchronization. Fresh test tabs have no application exceptions. TypeScript checking and desktop executable/NSIS debug packaging pass. No visible app or installer was operated.

## Explicit boundaries

- Import/save/export limits remain 64 MB compressed, 500,000 triangles, 1.5 million vertices and bounded ZIP expansion. Mesh XML is counted before DOM allocation; the existing Leclerc source has 1,538,614 triangles and is explicitly rejected before parsing. Simplify it in Orca first.
- Multiple plates, modifiers, support/seam face data, standard 3MF material/texture resources, variable layer-height profiles and unsupported part/height settings require preparation in Orca. Unsafe/missing component paths, cycles, malformed painting and missing palette references block import while keeping the previous model.
- Painted sub-triangles are preserved for Orca; the viewer shows part base colors, not an exact painting or slicing preview. Mirrored painted components are rejected to avoid changing paint subdivision meaning. No paint editor is added.
- Color-by-height data requires the original upright Z orientation, 100% Z scale and zero Z offset. Unsafe edits block export. XY movement, Z-axis rotation and XY-only scale remain available. Unsupported custom layer commands are rejected.
- Two used colors cannot share a nozzle on a multi-nozzle preset without filament switching. Out-of-range nozzles, missing/incompatible/ambiguous presets, incompatible beds/processes, conflicting profile value shapes and incomplete physical maps produce explicit blocking guidance.
- Bounds remain rectangular; exact exclusions require Orca review. Native GUI import inspection and actual slicing/printing across other Orca versions, hardware and arbitrary projects are not certified by these background tests. This is not an unconditional “bulletproof” claim.
- Real AI, uploads, keys and billing remain disabled. The bundled registry is synthetic; the full production registry still needs to be supplied.
