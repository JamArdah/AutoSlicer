import { Modal } from './Modal';
import { createContext, useContext, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Clock3, FileBox, RotateCcw, ShieldCheck } from 'lucide-react';
import { decodeProject, encodeProject, maximumProjectBytes, type ProjectSetup } from '../lib/projectFile';
import { disposeObject3D } from '../lib/modelImport';
import { parseManualValue, validateSetting } from '../lib/settingValidation';
import { useModelProject } from './ModelProjectContext';
import { useOrca } from './OrcaContext';
import { useValidation } from './ValidationContext';
import { useLocalData } from './LocalDataContext';
import { readLocalFile, policyVersion, type LibraryRecord } from '../lib/localData';

type ProjectFileActions = {
  save: (as?: boolean) => Promise<boolean>; open: () => void; newProject: () => void;
  importModel: () => void; quit: () => void; dirty: boolean; busy: boolean;
  fileName: string; message: string; error: string;
  openLocal: (record: LibraryRecord) => void;
};
const ProjectFileContext = createContext<ProjectFileActions | null>(null);

export function ProjectFileProvider({ children }: { children: ReactNode }) {
  const modelState = useModelProject();
  const { importedModel, inputs, historicalReview, importStatus } = modelState;
  const orca = useOrca();
  const validation = useValidation();
  const local = useLocalData();
  const [recovery, setRecovery] = useState(() => local.records.find(record => record.kind === 'recovery') ?? null);
  const autosaving = useRef(false);
  const lastAutosave = useRef('');
  const [autosaveTick, setAutosaveTick] = useState(0);
  const projectEpoch = useRef(0);
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const [path, setPath] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [baseline, setBaseline] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [prompt, setPrompt] = useState(false);
  const busyRef = useRef(false);
  const guardRef = useRef(false);
  const resolvePrompt = useRef<((answer: 'save' | 'discard' | 'cancel') => void) | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingLaunch = useRef<{ path: string | null; error: string | null } | null>(null);
  const restoredSetup = useRef<ProjectSetup | null>(null);
  const restoredId = useRef<string | null>(null);
  const observedId = useRef<string | null>(null);
  const stamp = JSON.stringify([importedModel?.id, importedModel?.transform, inputs, orca.selection, validation.overrides, historicalReview]);
  const stampRef = useRef(stamp); stampRef.current = stamp;
  const dirty = !!importedModel && stamp !== baseline;
  const current = useRef({ dirty, save, withGuard, openLaunched, canReceiveLaunch: false });
  current.current = { dirty, save, withGuard, openLaunched, canReceiveLaunch: !busy && !prompt && !recovery && importStatus !== 'loading' && local.preferences.consentVersion === policyVersion };

  useEffect(() => {
    if (!isTauri()) return;
    let stopped = false, polling = false;
    async function poll() {
      if (stopped || polling || !current.current.canReceiveLaunch || busyRef.current || guardRef.current || document.querySelector('dialog[open]')) return;
      polling = true;
      try {
        if (!pendingLaunch.current) pendingLaunch.current = await invoke<{ path: string | null; error: string | null } | null>('take_launch_request');
        if (stopped || !pendingLaunch.current || !current.current.canReceiveLaunch || busyRef.current || guardRef.current || document.querySelector('dialog[open]')) return;
        const request = pendingLaunch.current; pendingLaunch.current = null;
        if (request.error) setError(request.error);
        else if (request.path) await current.current.withGuard(() => current.current.openLaunched(request.path!));
      } catch (reason) { if (!stopped) setError(`Windows project opening could not complete: ${String(reason)}`); }
      finally { polling = false; }
    }
    const timer = window.setInterval(() => { void poll(); }, 1000);
    return () => { stopped = true; window.clearInterval(timer); };
  }, []);

  function snapshotSetup(): ProjectSetup {
    const setup: ProjectSetup = { selection: { ...orca.selection }, names: { machine: orca.printer?.name ?? '', filament: orca.filament?.name ?? '', process: orca.process?.name ?? '' } };
    if (restoredSetup.current && (!orca.catalog || orca.projectSetupWarnings.length)) {
      for (const scope of ['machine', 'filament', 'process'] as const) if (!setup.selection[scope]) {
        setup.selection[scope] = restoredSetup.current.selection[scope]; setup.names[scope] = restoredSetup.current.names[scope];
      }
      if (!setup.selection.bed) setup.selection.bed = restoredSetup.current.selection.bed;
    }
    return setup;
  }
  async function remember(data: Uint8Array, name: string, savedPath: string | null) {
    const existing = savedPath ? local.records.find(r => r.kind === 'recent' && r.details.path === savedPath) : undefined;
    await local.put({ id: existing?.id ?? crypto.randomUUID(), kind: 'recent', name, date: new Date().toISOString(), details: { path: savedPath } }, { project: data });
    for (const record of local.records.filter(r => r.kind === 'recent' && r.id !== existing?.id).slice(9)) await local.remove(record.id);
  }
  useEffect(() => {
    if (!local.preferences.autosave || recovery || !dirty || !importedModel || importStatus !== 'ready' || busy || prompt || lastAutosave.current === stamp) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (autosaving.current) return;
      autosaving.current = true;
      const epoch = projectEpoch.current;
      try {
        const bytes = await encodeProject(importedModel, { inputs, setup: snapshotSetup(), overrides: validation.overrides, review: historicalReview });
        if (cancelled || epoch !== projectEpoch.current) return;
        await local.put({ id: 'recovery', kind: 'recovery', name: (fileName || `${importedModel.fileName}.autoslicer`).slice(0, 180), date: new Date().toISOString(), details: {} }, { project: bytes });
        if (epoch !== projectEpoch.current) await local.remove('recovery');
        else { lastAutosave.current = stamp; setRecoveryMessage('Recovery copy saved locally.'); }
      } catch (e) { if (!cancelled) setRecoveryMessage(`Recovery save failed: ${String(e)}`); }
      finally { autosaving.current = false; if (stampRef.current !== stamp) setAutosaveTick(value => value + 1); }
    }, 2000);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [stamp, dirty, busy, prompt, recovery, local.preferences.autosave, autosaveTick]);
  async function clearRecovery() { projectEpoch.current += 1; lastAutosave.current = ''; await local.remove('recovery'); setRecovery(null); setRecoveryMessage(''); }
  function openLocal(record: LibraryRecord) {
    void withGuard(async () => {
      busyRef.current = true; setBusy(true);
      try { await load(await readLocalFile(record.id, 'project'), null, record.name.endsWith('.autoslicer') ? record.name : `${record.name.replace(/\.[^.]+$/, '')}.autoslicer`); if (record.kind === 'recovery') { restoredId.current = null; setBaseline(''); } await clearRecovery(); window.location.hash = 'new-project'; }
      finally { busyRef.current = false; setBusy(false); }
    });
  }

  useEffect(() => {
    if (restoredId.current && importedModel?.id === restoredId.current) {
      setBaseline(stamp); restoredId.current = null;
    } else if (observedId.current !== (importedModel?.id ?? null) && modelState.origin === 'import') {
      setPath(null); setFileName(''); setBaseline(''); restoredSetup.current = null; setMessage('');
    }
    observedId.current = importedModel?.id ?? null;
  }, [importedModel?.id]);

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => { if (current.current.dirty || busyRef.current) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', beforeUnload);
    let unlisten: (() => void) | undefined;
    let disposed = false;
    if (isTauri()) void getCurrentWindow().onCloseRequested(event => {
      if (current.current.dirty || busyRef.current || guardRef.current) {
        event.preventDefault();
        void current.current.withGuard(async () => { await clearRecovery(); await getCurrentWindow().destroy(); });
      }
    }).then(stop => { if (disposed) stop(); else unlisten = stop; }).catch(() => setError('Close protection could not start. Save your project before closing AutoSlicer.'));
    return () => { disposed = true; unlisten?.(); window.removeEventListener('beforeunload', beforeUnload); };
  }, []);

  async function save(as = false): Promise<boolean> {
    if (busyRef.current || !importedModel || importStatus !== 'ready') return false;
    busyRef.current = true; setBusy(true); setError(''); setMessage('Saving project…');
    const savingStamp = stamp;
    try {
      if (!validation.registry) throw new Error('The setting registry is unavailable.');
      for (const override of validation.overrides) {
        const entry = validation.registry.byKey.get(override.key);
        if (!entry) throw new Error(`Unknown Manual Override: ${override.key}. Remove it before saving.`);
        const parsed = parseManualValue(entry, override.raw);
        const result = validateSetting(entry, parsed, validation.printerSettings);
        if (!result.valid || JSON.stringify(parsed) !== JSON.stringify(override.value) || (result.warnings.length && !override.warningAcknowledged)) {
          throw new Error(`Fix Manual Override ${entry.display_name} before saving. ${result.errors.join(' ')}`);
        }
      }
      const setup: ProjectSetup = { selection: { ...orca.selection },
        names: { machine: orca.printer?.name ?? '', filament: orca.filament?.name ?? '', process: orca.process?.name ?? '' } };
      if (restoredSetup.current && (!orca.catalog || orca.projectSetupWarnings.length)) {
        // Keep unavailable references when resaving; explicit setup edits clear these warnings.
        for (const scope of ['machine', 'filament', 'process'] as const) {
          if (!setup.selection[scope]) { setup.selection[scope] = restoredSetup.current.selection[scope]; setup.names[scope] = restoredSetup.current.names[scope]; }
        }
        if (!setup.selection.bed) setup.selection.bed = restoredSetup.current.selection.bed;
      }
      const data = await encodeProject(importedModel, { inputs, setup, overrides: validation.overrides, review: historicalReview });
      const name = fileName || `${importedModel.fileName.replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').slice(0, 110)}.autoslicer`;
      if (isTauri()) {
        const saved = await invoke<string | null>('save_autoslicer_project', { fileName: name, data: Array.from(data), projectPath: as ? null : path,
          appPath: orca.appPath, configPath: orca.configPath });
        if (!saved) { setMessage('Save cancelled.'); return false; }
        setPath(saved); setFileName(saved.split(/[\\/]/).pop() ?? name); setBaseline(savingStamp); setMessage('AutoSlicer project saved.');
        try { await remember(data, name, saved); if (stampRef.current === savingStamp) await clearRecovery(); }
        catch (e) { setError(`Project saved, but recent/recovery storage failed: ${String(e)}`); }
      } else {
        const url = URL.createObjectURL(new Blob([new Uint8Array(data).buffer], { type: 'application/octet-stream' }));
        const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; document.body.append(anchor); anchor.click(); anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        setMessage('Project download requested. Check that the file was saved before discarding your work.');
        await remember(data, name, null);
        // The browser cannot confirm whether a requested download actually reached disk.
        return false;
      }
      return true;
    } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); setMessage(''); return false; }
    finally { busyRef.current = false; setBusy(false); }
  }

  async function withGuard(action: () => void | Promise<void>) {
    if (busyRef.current || guardRef.current || importStatus === 'loading' || local.preferences.consentVersion !== policyVersion) return;
    guardRef.current = true;
    try {
      if (dirty) {
        const answer = await new Promise<'save' | 'discard' | 'cancel'>(resolve => { resolvePrompt.current = resolve; setPrompt(true); });
        if (answer === 'cancel') return;
        if (answer === 'save') {
          const savingStamp = stampRef.current;
          if (!await current.current.save()) return;
          if (stampRef.current !== savingStamp) { setError('Project changed while saving. Save the latest changes before continuing.'); return; }
        }
      }
      await action();
    } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); }
    finally { guardRef.current = false; }
  }

  async function load(data: Uint8Array, nextPath: string | null, name: string) {
    const initialStamp = stampRef.current;
    const { manifest, model } = await decodeProject(data);
    try {
      if (stampRef.current !== initialStamp) throw new Error('Project changed during opening. Try Open again after it finishes.');
      if (!validation.registry) throw new Error('The setting registry is unavailable.');
      // Validate exact values before committing. Printer limits are checked after local profile resolution.
      for (const override of manifest.overrides) {
        const entry = validation.registry.byKey.get(override.key);
        if (!entry) throw new Error(`This project uses an unavailable Manual Override: ${override.key}.`);
        const parsed = parseManualValue(entry, override.raw);
        const result = validateSetting({ ...entry, validation_rules: entry.validation_rules?.filter(rule => rule !== 'printer_ratio') }, parsed, {});
        if (!result.valid || JSON.stringify(parsed) !== JSON.stringify(override.value) || (result.warnings.length && !override.warningAcknowledged)) throw new Error(`Invalid Manual Override in project: ${override.key}.`);
      }
      restoredSetup.current = manifest.setup; restoredId.current = model.id;
      modelState.replaceProject(model, manifest.inputs, manifest.review);
      validation.replaceOverrides(manifest.overrides); orca.restoreSetup(manifest.setup);
      setPath(nextPath); setFileName(name); setError('');
      setMessage('Project reopened. Check Orca setup and rerun the historical mock review before exporting.');
    } catch (reason) { disposeObject3D(model.object); throw reason; }
  }

  async function openNative() {
    if (!isTauri()) { inputRef.current?.click(); return; }
    busyRef.current = true; setBusy(true); setError('');
    try {
      const opened = await invoke<{ path: string; data: number[] } | null>('open_autoslicer_project');
      if (opened) {
        const name = opened.path.split(/[\\/]/).pop() ?? 'Project.autoslicer';
        await load(new Uint8Array(opened.data), opened.path, name);
        await clearRecovery(); await remember(new Uint8Array(opened.data), name, opened.path);
      }
      else setMessage('Open cancelled.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); }
    finally { busyRef.current = false; setBusy(false); }
  }

  async function openLaunched(requestedPath: string) {
    busyRef.current = true; setBusy(true); setError('');
    try {
      const opened = await invoke<{ path: string; data: number[] }>('open_launched_project', { projectPath: requestedPath });
      const name = opened.path.split(/[\\/]/).pop() ?? 'Project.autoslicer';
      await load(new Uint8Array(opened.data), opened.path, name);
      await clearRecovery(); await remember(new Uint8Array(opened.data), name, opened.path);
      window.location.hash = 'new-project';
    } finally { busyRef.current = false; setBusy(false); }
  }

  async function openBrowser(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file || busyRef.current) return;
    busyRef.current = true; setBusy(true); setError('');
    try {
      if (file.size > maximumProjectBytes) throw new Error('Project exceeds the 64 MB limit.');
      await load(new Uint8Array(await file.arrayBuffer()), null, file.name);
      await clearRecovery(); await remember(new Uint8Array(await file.arrayBuffer()), file.name, null);
    } catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); }
    finally { busyRef.current = false; setBusy(false); }
  }
  const newProject = () => { void withGuard(async () => { await clearRecovery(); modelState.clearImportedModel(); validation.replaceOverrides([]); setPath(null); setFileName(''); setBaseline(''); setMessage('New project ready.'); }); };
  const quit = () => { void withGuard(async () => { await clearRecovery(); if (isTauri()) await getCurrentWindow().destroy(); else setMessage('You can now close this browser tab.'); }); };

  return <ProjectFileContext.Provider value={{ save, openLocal, open: () => { void withGuard(openNative); }, newProject, importModel: () => { void withGuard(modelState.openModelPicker); }, quit, dirty, busy: busy || prompt || !!recovery, fileName, message: message || recoveryMessage, error: error || modelState.importError || '' }}>
    <input className="model-file-input" ref={inputRef} type="file" accept=".autoslicer" aria-label="Open an AutoSlicer project" onChange={openBrowser}/>
    <div className="project-file-workspace" {...(busy || prompt || recovery ? { inert: '' } : {})}>{children}</div>
    {recovery && <Modal label="Recover unsaved work"><section className="mock-modal recovery-dialog" aria-labelledby="recovery-title" aria-describedby="recovery-description">
      <header className="recovery-dialog__header">
        <span className="recovery-dialog__icon" aria-hidden="true"><RotateCcw size={23}/></span>
        <div><span className="recovery-dialog__eyebrow">Project recovery</span><h2 id="recovery-title">Recover unsaved work?</h2></div>
      </header>
      <div className="recovery-dialog__body">
        <p id="recovery-description">Pick up where you left off with your latest autosaved copy.</p>
        <div className="recovery-dialog__project">
          <FileBox size={23} aria-hidden="true"/>
          <div><strong>{recovery.name}</strong><span className="recovery-dialog__date"><Clock3 size={12} aria-hidden="true"/>Last autosaved <time dateTime={recovery.date}>{new Date(recovery.date).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></span></div>
        </div>
        <p className="recovery-dialog__note"><ShieldCheck size={16} aria-hidden="true"/><span>This copy stays on your device. It opens as an untitled project, leaving your saved file unchanged.</span></p>
        {error && <p className="recovery-dialog__error" role="alert">{error}</p>}
      </div>
      <footer className="recovery-dialog__actions">
        <button className="recovery-dialog__button" type="button" aria-label="Discard recovery copy" disabled={busy} onClick={() => { void clearRecovery().catch(e => setError(String(e))); }}>Discard copy</button>
        <button className="recovery-dialog__button recovery-dialog__button--primary" type="button" data-modal-autofocus autoFocus disabled={busy} onClick={() => openLocal(recovery)}><RotateCcw size={15} aria-hidden="true"/>Recover project</button>
      </footer>
    </section></Modal>}
    {busy && <Modal label="Saving or opening project"><section className="mock-modal" role="status" aria-live="polite"><div className="mock-modal__body">Saving or opening your project…</div></section></Modal>}
    {prompt && <Modal label="Save your changes" onClose={() => { setPrompt(false); resolvePrompt.current?.("cancel"); resolvePrompt.current = null; }}><section className="mock-modal" aria-labelledby="unsaved-title">
      <header className="mock-modal__header"><h2 id="unsaved-title">Save your changes?</h2></header>
      <div className="mock-modal__body"><p>This project has unsaved changes.</p></div>
      <footer className="mock-modal__actions">{(['cancel', 'discard', 'save'] as const).map(answer => <button className="mock-modal__button" type="button" autoFocus={answer === 'cancel'} key={answer} onClick={() => { setPrompt(false); resolvePrompt.current?.(answer); resolvePrompt.current = null; }}>{answer === 'save' ? 'Save and continue' : answer === 'discard' ? 'Discard changes' : 'Cancel'}</button>)}</footer>
    </section></Modal>}
  </ProjectFileContext.Provider>;
}

export function useProjectFile() {
  const value = useContext(ProjectFileContext);
  if (!value) throw new Error('ProjectFileProvider is required.');
  return value;
}
