# AutoSlicer

AutoSlicer is a Windows desktop companion for OrcaSlicer. Load an STL or 3MF, inspect the model on the plate, check the selected settings, then export a project to open in OrcaSlicer. The project keeps the final slicing step in OrcaSlicer.

## Run locally

Use a recent Node.js release with TypeScript stripping, npm, Rust and the [Tauri 2 Windows prerequisites](https://v2.tauri.app/start/prerequisites/). From the repository root, run `npm ci` followed by `npm run tauri:dev`. Use `npm run dev` for the browser development view.

Run `npm run typecheck`, `npm test` and `npm run build` to check the web application and backend. The desktop scanner expects Windows PowerShell. Use your own OrcaSlicer installation for real profile discovery.

The [product specification](docs/PRODUCT_SPEC.md) describes the original plan. Some ideas, including cloud AI and billing, remain placeholders. See [local workflow](docs/LOCAL_WORKFLOW.md), [project files](docs/PROJECT_FILES.md) and [model analysis](docs/MODEL_ANALYSIS.md) for implemented behavior. The registry includes test entries.

## History

The May mockups, August plate viewer and October desktop implementation were recovered from dated edits and surviving files. Related changes are grouped at the last recorded edit in each group. The final Windows round-trip checks are summarized in [Verification](VERIFICATION.md). Local examples use portable paths. Personal settings, printer profiles, test exports, screenshots, application binaries and reference installations are excluded. Earlier revisions can lack generated lockfiles or assets.
