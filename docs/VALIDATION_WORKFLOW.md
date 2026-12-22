# Offline registry validation preview

Use Settings → Manual Overrides, or the dedicated Manual Overrides workspace. The bundled five-entry registry is explicitly synthetic. Nothing from this preview changes a real exported Orca project.

1. Import a model, then choose a registered setting and enter its exact value. The bundled entries are synthetic preview samples. Percent accepts `25` or `25%`; booleans accept true/enabled or false/disabled.
2. Hard registry/printer-limit violations block saving. A value outside the recommended range requires acknowledging its risk before saving. Printer-dependent values require a loaded printer with the referenced limit.
3. Overrides belong to the current project, are shown in assistant context, and can be edited or removed. Save Project and separate recovery preserve them; importing a different model starts with none. No values are locked by default. The validator rechecks exact/typed values before applying them, including after printer changes.
4. Run offline review with the current description, explicit replies, selected filament, goals and pass. Standard evaluates core entries and matching conditional triggers; Deep also includes conditional and advanced entries. Tiers come from the registry.
5. Review accepted, rejected, and skipped suggestions. A provider cannot change a protected Manual Override. Unknown settings retain their original values. Invalid overrides block all application; risky provider suggestions are held for manual review. Changes to model/profiles/overrides clear old results.

The provider manager currently supports only the deterministic offline MockProvider. Managed cloud, BYOK, and future local modes are unavailable placeholders. The mock provider uses no keys, network AI calls, billing or uploads. [Model analysis](MODEL_ANALYSIS.md) runs locally and does not drive the mock recommendations.

Registry loading validates the supplied schema, metadata count/version/test marker, uniqueness, reserved names, ranges, and enum allowed values. Supported value rules are percent, boolean, non-negative, and registry-defined ratios to a selected printer value. Unsupported rules fail closed. Declarative dependencies/conflicts and explicit production serializers are integrated, but are not a full constraint solver. The full production registry must still be supplied before real setting optimization has broad coverage.

Run `npm run test:validation` for the offline rules. For export behavior and later desktop checks, see the [local workflow](LOCAL_WORKFLOW.md).

## Earlier local build checks

The paths below refer to locally built artifacts. The limitation record stays in the development workspace.

Checks: `npm test`, `npm run typecheck`, and `cargo test --manifest-path src-tauri/Cargo.toml`. The frontend is included in the rebuilt native executable and installer. Open `src-tauri/target/debug/autoslicer.exe` directly, keeping it beside its packaged resources, or run `src-tauri/target/debug/bundle/nsis/AutoSlicer_0.1.0_x64-setup.exe` to install it yourself. The original A1 fixture no longer crashed after the missing color was supplied. See the [later desktop checks](LOCAL_WORKFLOW.md#earlier-verification) for tested behavior and remaining limits.

## Local workflow update (2026-10-04)

Privacy agreement/preferences, actual export history/reports, feedback/photos/local lessons, recent snapshots, and recovery now work locally. See LOCAL_WORKFLOW.md. Full production registry data is still absent. A validated registry bundle can be imported under Advanced / Developer; supported versions, explicit formatters, executable constraints, exact overrides, and a fresh review gate production changes. Synthetic previews never enter real exports. The prior box crash is user-confirmed fixed by supplying the missing project color; native history reopening and broader GUI compatibility remain separate checks.
