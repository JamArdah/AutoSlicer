# Local Orca connection

Open **Orca setup** in the top tab strip, or **Settings → OrcaSlicer Connection**.

1. Choose **Auto-detect**, or enter the full OrcaSlicer `.exe` path and configuration folder, then choose **Connect / Rescan profiles**.
2. Select a printer/nozzle variant, filament profile, process profile, and bed surface.
3. Wait for **Base setup loaded and saved locally**. The selected profiles' inherited values are now available to AutoSlicer.
4. Return to **Project**. The viewer uses the printer's printable-area polygon and height. Model geometry keeps its millimeter scale.

Paths and selected profile IDs are saved in local app/browser storage. Restarting re-reads the source profiles; a saved selection is not treated as a successful connection before scanning completes. Missing, invalid, or incompatible saved choices are cleared. Re-selecting the same printer preserves valid choices. Changing printer clears only incompatible filament/process/bed choices; changing filament retains a supported bed.

The scanner reads installation `resources/profiles`, configuration `system`, and configuration `user` profile JSON, plus a narrow projection of `OrcaSlicer.conf` for enabled models/filaments and current preset choices. Credentials and device data are not returned. It ignores logs, backup folders, and directory links. Cached system profiles supersede installed defaults with the same vendor/scope/name. A uniquely inferred active account excludes inactive-account presets; ambiguous accounts are reported rather than guessed. Parent profiles resolve within their vendor or user account; missing parents, ambiguous names, cycles, and unsupported inheritance formats are reported rather than guessed. Unknown profile fields survive resolution unchanged.

Explicit compatible-printer lists are matched against the selected printer and its ancestry so custom printer presets can use their base printer's filament/process profiles. Common compatibility expressions are evaluated by a bounded parser without eval; unsupported expressions exclude choices with diagnostics. Selectors provide search and place user presets first. When there is no previous AutoSlicer selection, unambiguous current Orca choices are loaded automatically. Missing/unreadable enabled configuration falls back to user presets with a warning. Bed choices come from recognized temperature fields in the selected filament profile; this is not proof of physical plate/material compatibility. Single- and multi-nozzle printers are supported. Project colors and nozzles chooses a compatible local profile, preview color and physical nozzle for each filament slot; every slot must support the selected bed, and the process must fit the nozzle limits. Unsupported or ambiguous matches require an explicit selection.

## Current runtime and limits

- Windows PowerShell is the shared profile reader. For missing filament/default nozzle fields it invokes the installed Orca only to export defaults, in an isolated temporary data directory, without a model, slicing or printer actions. AutoSlicer owns its implementation; no Orca source code or visual assets are used.
- The Tauri `orca_read` command is registered and the scanner is included as a bundled resource. Desktop compilation passes with Rust/MSVC installed; native GUI connection/save/open verification remains pending.
- During `npm run dev`, a same-origin loopback endpoint invokes the same scanner. It accepts JSON POST requests only. A static browser build cannot scan local profiles.
- PowerShell's script setting is scoped to the scanner child process; no machine execution policy is changed. Enterprise policy can still prevent it from running.
- Auto-detection checks common Windows installation paths and `%APPDATA%\OrcaSlicer`. Portable/custom locations require manual paths. UNC/network paths and directory links are unsupported.
- Large profile libraries can take approximately a minute to scan. Scans are limited to 60,000 directory entries, 4 MB per profile, and 64 inheritance levels. Development requests time out after two minutes.
- Selectable installed profiles must declare `instantiation: true`. User presets without this field can be selected. Machine-model metadata is not itself a selectable printer preset.
- The profile-derived plate is original procedural geometry. Fit warnings/export checks use transformed bounding coordinates, not exclusion zones or exact model-to-bed polygon containment.
- Draggable and numeric transforms, editable `.autoslicer` save/reopen, separate recovery, and real base-profile 3MF generation are implemented. Offline reviews use synthetic sample data until the production registry is provided. Desktop Save/Open commands are implemented but final native dialog/button checks remain unverified. See [Export workflow](EXPORT_WORKFLOW.md) and [hardening verification](WORKFLOW_HARDENING.md).

## Verification

With Node.js 24 and Windows PowerShell available:

```powershell
npm run test:orca
npm run test:export
npm run typecheck
npm run build
```

The scanner regression check uses synthetic disposable files. It verifies cached defaults, user overrides, inherited dimensions/nozzles, unknown-field preservation, missing/cyclic/unsupported parents, invalid JSON, profile sorting, invalid paths, out-of-catalog IDs, account metadata, and unchanged input files. A separate check verifies compatibility filtering for custom printer ancestry.

Current choices include numbered filament presets and their colors, without exposing other OrcaSlicer.conf data. A resolve request can load a printer, process and up to 64 unique filament profiles. Original settings/defaults applied are retained separately in export reports. See [Multi-color support](MULTICOLOR_SUPPORT.md).
