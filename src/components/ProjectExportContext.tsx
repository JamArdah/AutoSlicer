import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { X } from 'lucide-react';
import { useModelProject } from './ModelProjectContext';
import { useOrca } from './OrcaContext';
import { bedLabels } from '../lib/orca';
import { generateProject, projectSettings, type ExportSetup } from '../lib/projectExport';
import { unknownSettings } from '../lib/settingRegistry';
import { encodeProject } from '../lib/projectFile';
import { useLocalData } from './LocalDataContext';
import { useValidation } from './ValidationContext';
import { Modal } from './Modal';
import { geometryIssue, placementIssue } from '../lib/modelLimits';
import { reviewInputStamp } from '../lib/workflow';
import { useFilaments } from './FilamentContext';
import { ModelAnalysisPanel } from './ModelAnalysisPanel';

const ProjectExportContext = createContext<{ openExport: (onLaunch?: () => void) => void; exported: boolean; busy: boolean; issues: string[] } | null>(null);

export function ProjectExportProvider({ children }: { children: ReactNode }) {
  const { importedModel, analysis, importStatus, inputs, historicalReview } = useModelProject();
  const local = useLocalData();
  const validation = useValidation();
  const colors = useFilaments();
  const { ready, printer, filament, process, buildVolume, selection, resolved, catalog, orcaVersion } = useOrca();
  const [visible, setVisible] = useState(false);
  const [applyChanges, setApplyChanges] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState<{ path: string; appPath: string; stamp: string } | null>(null);
  const [exportedStamp, setExportedStamp] = useState('');
  const busyRef = useRef(false);
  const onLaunchRef = useRef<(() => void) | undefined>();
  const stamp = JSON.stringify([importedModel?.id, importedModel?.revision, reviewInputStamp(inputs), selection, resolved, catalog?.appPath, orcaVersion, validation.fingerprint, applyChanges]);
  useEffect(() => { setSaved(null); setMessage(''); setError(null); }, [stamp]);
  useEffect(() => { if (!validation.registry || validation.registry.testOnly) setApplyChanges(false); }, [validation.registry]);
  const orca = useOrca();
  const issues = [...colors.issues, !importedModel ? 'Import a model in Project.' : '', importStatus === 'loading' ? 'Wait for model import to finish.' : '',
    importedModel && !inputs.orientationConfirmed ? 'Confirm the current model orientation in Project.' : '',
    !ready ? orca.setupIssue || (orca.resolving ? 'Wait for your selected profiles to load.' : 'Choose a compatible filament, process, and bed in Orca setup.') : '',
    importedModel ? geometryIssue(importedModel) : '', importedModel && buildVolume ? placementIssue(importedModel, buildVolume) : '',
    !applyChanges && validation.registry && !validation.registry.testOnly && validation.overrides.length ? 'Enable validated changes to enforce your real Manual Overrides.' : '',
    applyChanges && (!validation.registry || validation.registry.testOnly || validation.review?.fingerprint !== validation.fingerprint) ? 'Run a fresh review with a production registry before applying changes.' : '',
    applyChanges && validation.registry && !validation.registry.supportedVersions.includes(orcaVersion) ? 'Confirm an Orca version supported by this registry in Orca setup.' : '',
    applyChanges && validation.review?.overrideErrors.length ? 'Fix the invalid Manual Overrides listed in the review before exporting.' : ''].filter(Boolean);
  const canSave = !issues.length;

  function openExport(onLaunch?: () => void) {
    onLaunchRef.current = onLaunch;
    setVisible(true); setError(null);
  }

  async function save() {
    if (busyRef.current || !canSave || !importedModel || !printer || !filament || !process || !buildVolume || !catalog) return;
    busyRef.current = true; setBusy(true); setError(null); setMessage('Preparing your base project…');
    try {
      // Give React a frame to display the busy state before serializing geometry.
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      const registry = validation.registry;
      if (registry && !registry.testOnly && validation.overrides.length && !applyChanges) throw new Error('Enable validated changes to enforce your real Manual Overrides, or remove them before exporting a base project.');
      if (applyChanges && (!registry || registry.testOnly || !validation.review || validation.review.fingerprint !== validation.fingerprint)) throw new Error('Load a production registry and run a fresh offline review before exporting changes.');
      if (!colors.setup || !colors.ready) throw new Error('Resolve the project filament and nozzle assignments before exporting.');
      const exportSetup: ExportSetup = { ...colors.setup,
        validation: applyChanges && registry && validation.review ? { registry, overrides: validation.overrides, recommendations: validation.review.recommendations, deep: validation.review.deep, triggers: validation.review.triggers, orcaVersion } : undefined };
      const exportedSettings = projectSettings(exportSetup);
      const data = await generateProject(importedModel, exportSetup);
      const stem = importedModel.fileName.replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 110) || 'model';
      const fileName = `${stem}-autoslicer.3mf`;
      const snapshot = await encodeProject(importedModel, { inputs, overrides: validation.overrides, review: historicalReview,
        setup: { selection, names: { machine: printer.name, filament: filament.name, process: process.name } } });
      async function recordExport(path: string | null) {
        try {
          await local.put({ id: crypto.randomUUID(), kind: 'history', name: importedModel!.fileName, date: new Date().toISOString(), details: {
            printer: printer!.name, nozzle: resolved.find(p => p.id === selection.machine)?.settings.nozzle_diameter,
            material: colors.filaments.map(s => s.profile.material.join(', ') || s.profile.name).join(' / '), filament: colors.filaments.map(s => s.profile.name).join(' / '), filamentSlots: inputs.filamentSlots, partFilaments: inputs.partFilaments, process: process!.name, bed: selection.bed,
            goal: inputs.description || inputs.reviewGoal, prompt: inputs.prompt, answers: inputs.answers,
            dimensions: importedModel!.dimensionsMm, transform: importedModel!.transform, presets: inputs.selectedPresets, geometryAnalysis: analysis,
            depth: inputs.aiPassType, analysisMode: local.preferences.analysisMode, provider: 'Offline MockProvider / base export', model: null,
            credits: null, path, overrides: validation.overrides, overrideApplication: applyChanges ? 'Production registry changes revalidated and applied' : 'Base export; no test keys applied',
            review: exportedSettings.validationReport, previewReview: historicalReview, compatibilityAdjustments: exportedSettings.compatibilityAdjustments,
            registryVersion: registry?.version ?? null, orcaVersion: orcaVersion || null,
            unknownKeys: registry ? unknownSettings(registry, exportedSettings.settings) : Object.keys(exportedSettings.settings),
            lessons: local.preferences.useLessons ? local.records.filter(r => r.kind === 'lesson' && r.enabled).map(r => r.lesson) : []
          } }, { export: data, project: snapshot });
        } catch (e) { setError(`The export was saved, but its local history copy failed: ${String(e)}`); }
      }
      if (isTauri()) {
        const path = await invoke<string | null>('save_3mf', { fileName, data: Array.from(data), appPath: catalog.appPath, configPath: catalog.configPath });
        if (path) { setSaved({ path, appPath: catalog.appPath, stamp }); setExportedStamp(stamp); setMessage('3MF saved. Open it in OrcaSlicer. Save Project separately to keep editable AutoSlicer work.'); await recordExport(path); }
        else setMessage('Save cancelled.');
      } else {
        const url = URL.createObjectURL(new Blob([new Uint8Array(data).buffer], { type: 'application/vnd.ms-package.3dmanufacturing-3dmodel+xml' }));
        const anchor = document.createElement('a'); anchor.href = url; anchor.download = fileName;
        document.body.append(anchor); anchor.click(); anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        setExportedStamp(stamp); setMessage('3MF download requested. Open it in OrcaSlicer. Save Project separately to keep editable AutoSlicer work.');
        await recordExport(null);
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); setMessage(''); }
    finally { busyRef.current = false; setBusy(false); }
  }

  async function launch() {
    if (busyRef.current || !saved || saved.stamp !== stamp) return;
    busyRef.current = true; setBusy(true); setError(null);
    try {
      await invoke('open_in_orca', { appPath: saved.appPath, projectPath: saved.path });
      setMessage('OrcaSlicer started with the saved project. Review the model and settings there before slicing.');
      onLaunchRef.current?.();
    } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); }
    finally { busyRef.current = false; setBusy(false); }
  }

  return <ProjectExportContext.Provider value={{ openExport, exported: exportedStamp === stamp, busy, issues }}>
    {children}
    {visible && <Modal label="Export Orca project" onClose={busy ? undefined : () => setVisible(false)}>
      <section className="mock-modal project-export" aria-labelledby="export-title">
        <header className="mock-modal__header"><h2 id="export-title">Export Orca project</h2>
          <button type="button" aria-label="Close export" disabled={busy} onClick={() => setVisible(false)}><X size={16}/></button></header>
        <div className="mock-modal__body">
        <ModelAnalysisPanel />
          <p>Create a single-plate Orca project using your current placement, filament colors, nozzle assignments and selected base profiles.</p>
          {validation.registry?.testOnly && <p>Synthetic test recommendations and overrides are preview-only. They will not change this 3MF.</p>}
          <label className="validation-checkbox"><input type="checkbox" checked={applyChanges} disabled={!validation.registry || validation.registry.testOnly} onChange={e => setApplyChanges(e.target.checked)}/>Apply validated offline recommendations and real Manual Overrides (requires a production registry and fresh review)</label>
          <dl><dt>Model</dt><dd>{importedModel?.fileName ?? 'Import a model first'}</dd>
            <dt>Printer</dt><dd>{printer?.name ?? 'Choose Orca setup'}</dd>
            <dt>Filaments</dt><dd>{colors.filaments.map((s,i) => `${i+1}: ${s.profile.name} (${s.color}) → nozzle ${s.tool}`).join('; ') || 'Choose project filaments in Orca setup'}</dd>
            <dt>Process</dt><dd>{process?.name ?? 'Choose a process'}</dd>
            <dt>Bed</dt><dd>{bedLabels[selection.bed] ?? 'Choose a bed surface'}</dd></dl>
          {!!issues.length && <div className="export-next-steps" role="status"><strong>Before you export</strong><ul>{issues.map(issue => <li key={issue}>{issue}</li>)}</ul><div className="local-actions">{[['Project', 'new-project'], ['Orca setup', 'connect-orca'], ['Manual Overrides', 'manual-overrides'], ['Registry settings', 'settings']].map(([label, target]) => <button key={target} onClick={() => { setVisible(false); window.location.hash = target; }}>Go to {label}</button>)}</div></div>}
          <p>Part and retained paint/height assignments use the numbered filament slots. Review color changes, flushing, wipe tower, supports, bed exclusions and compatibility in Orca.</p>
          {!isTauri() && <p>The browser can download the project. Direct opening in Orca requires the Windows desktop app.</p>}
          {saved && saved.stamp === stamp && <p className="project-export__path">{saved.path}</p>}
          {message && <p role="status" aria-live="polite">{message}</p>}
          {error && <p className="project-export__error" role="alert">{error}</p>}
        </div>
        <footer className="mock-modal__actions">
          <button className="mock-modal__button" type="button" disabled={!canSave || busy} onClick={save}>{busy ? 'Working…' : isTauri() ? 'Save 3MF…' : 'Download 3MF'}</button>
          <button className="mock-modal__button" type="button" disabled={busy || !saved || saved.stamp !== stamp || !isTauri()} onClick={launch}>Open in OrcaSlicer</button>
        </footer>
      </section>
    </Modal>}
  </ProjectExportContext.Provider>;
}

export function useProjectExport() {
  const context = useContext(ProjectExportContext);
  if (!context) throw new Error('Project export requires ProjectExportProvider.');
  return context;
}
