import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { X } from 'lucide-react';
import { useModelProject } from './ModelProjectContext';
import { useOrca } from './OrcaContext';
import { bedLabels } from '../lib/orca';
import { generateProject } from '../lib/projectExport';

const ProjectExportContext = createContext<{ openExport: (onLaunch?: () => void) => void } | null>(null);

export function ProjectExportProvider({ children }: { children: ReactNode }) {
  const { importedModel, importStatus } = useModelProject();
  const { ready, printer, filament, process, buildVolume, selection, resolved, catalog } = useOrca();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState<{ path: string; appPath: string; stamp: string } | null>(null);
  const busyRef = useRef(false);
  const onLaunchRef = useRef<(() => void) | undefined>();
  const stamp = JSON.stringify([importedModel?.id, importedModel?.revision, selection, resolved, catalog?.appPath]);
  useEffect(() => { setSaved(null); setMessage(''); setError(null); }, [stamp]);
  const canSave = ready && !!importedModel && importStatus === 'ready';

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
      const data = await generateProject(importedModel, { printer, filament, process, volume: buildVolume, bed: selection.bed, resolved });
      const stem = importedModel.fileName.replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 110) || 'model';
      const fileName = `${stem}-autoslicer.3mf`;
      if (isTauri()) {
        const path = await invoke<string | null>('save_3mf', { fileName, data: Array.from(data), appPath: catalog.appPath, configPath: catalog.configPath });
        if (path) { setSaved({ path, appPath: catalog.appPath, stamp }); setMessage('Project saved. You can now open it in OrcaSlicer.'); }
        else setMessage('Save cancelled.');
      } else {
        const url = URL.createObjectURL(new Blob([new Uint8Array(data).buffer], { type: 'application/vnd.ms-package.3dmanufacturing-3dmodel+xml' }));
        const anchor = document.createElement('a'); anchor.href = url; anchor.download = fileName;
        document.body.append(anchor); anchor.click(); anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        setMessage('Download requested. Open the downloaded project in OrcaSlicer to review it.');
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

  return <ProjectExportContext.Provider value={{ openExport }}>
    {children}
    {visible && <div className="mock-modal-backdrop" role="presentation">
      <section className="mock-modal project-export" role="dialog" aria-modal="true" aria-labelledby="export-title">
        <header className="mock-modal__header"><h2 id="export-title">Export base project</h2>
          <button type="button" aria-label="Close export" disabled={busy} onClick={() => setVisible(false)}><X size={16}/></button></header>
        <div className="mock-modal__body">
          <p>Creates an experimental, single-plate Orca project using your model’s current placement and selected base profiles, with project compatibility formatting. Test-registry recommendations and Manual Overrides are preview-only and are not applied to this export.</p>
          <p>The corrected test project opens successfully in OrcaSlicer 2.4.2. Compatibility with other models and setups still needs verification.</p>
          <dl><dt>Model</dt><dd>{importedModel?.fileName ?? 'Import a model first'}</dd>
            <dt>Printer</dt><dd>{printer?.name ?? 'Choose Orca setup'}</dd>
            <dt>Filament</dt><dd>{filament?.name ?? 'Choose a filament'}</dd>
            <dt>Process</dt><dd>{process?.name ?? 'Choose a process'}</dd>
            <dt>Bed</dt><dd>{bedLabels[selection.bed] ?? 'Choose a bed surface'}</dd></dl>
          {!canSave && <p role="status">Import a model and finish loading all selections in Orca setup to enable saving.</p>}
          <p>All imported meshes use the selected single filament. Review supports, bed exclusions, fit, and compatibility in Orca.</p>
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
    </div>}
  </ProjectExportContext.Provider>;
}

export function useProjectExport() {
  const context = useContext(ProjectExportContext);
  if (!context) throw new Error('Project export requires ProjectExportProvider.');
  return context;
}
