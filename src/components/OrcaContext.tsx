import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { bedLabels, currentOrcaSelection, emptyOrcaSelection, printerExportIssue, profilesForPrinter, readOrca, restoreProjectSelection, type OrcaCatalog, type OrcaSelection, type ResolvedProfile } from '../lib/orca';
import type { ProjectSetup } from '../lib/projectFile';

const storageKey = 'autoslicer-orca-setup-v1';
type SavedSetup = { appPath: string; configPath: string; selection: OrcaSelection };
function readSaved(): SavedSetup {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (typeof value?.appPath === 'string' && typeof value?.configPath === 'string') {
      const selection = { ...emptyOrcaSelection };
      for (const key of Object.keys(selection) as (keyof OrcaSelection)[]) {
        if (typeof value.selection?.[key] === 'string') selection[key] = value.selection[key];
      }
      return { appPath: value.appPath, configPath: value.configPath, selection };
    }
  } catch { /* A corrupt saved setup can be replaced by connecting again. */ }
  return { appPath: '', configPath: '', selection: { ...emptyOrcaSelection } };
}

function useOrcaState() {
  const [saved] = useState(readSaved);
  const [appPath, setAppPath] = useState(saved.appPath);
  const [configPath, setConfigPath] = useState(saved.configPath);
  const [catalog, setCatalog] = useState<OrcaCatalog | null>(null);
  const [selection, setSelection] = useState(saved.selection);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolved, setResolved] = useState<ResolvedProfile[]>([]);
  const [extraProfileIds, setExtraProfileIds] = useState<string[]>([]);
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const scanSequence = useRef(0);
  const autoScanStarted = useRef(false);
  const pendingSetup = useRef<ProjectSetup | null>(null);
  const [projectSetupWarnings, setProjectSetupWarnings] = useState<string[]>([]);
  const [profileRevision, setProfileRevision] = useState(0);
  const [confirmedVersion, setConfirmedVersion] = useState<{ path: string; version: string }>(() => {
    try { const v = JSON.parse(localStorage.getItem('autoslicer-orca-version-v1') ?? 'null'); if (typeof v?.path === 'string' && /^\d+\.\d+\.\d+$/.test(v?.version)) return v; } catch { /* Require a fresh confirmation. */ }
    return { path: '', version: '' };
  });
  const orcaVersion = catalog?.appVersion || (confirmedVersion.path === catalog?.appPath ? confirmedVersion.version : '');
  function confirmVersion(version: string) {
    if (!catalog || !/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Enter the version shown in Orca’s About dialog, such as major.minor.patch.');
    const value = { path: catalog.appPath, version };
    localStorage.setItem('autoslicer-orca-version-v1', JSON.stringify(value)); setConfirmedVersion(value);
  }
  function restoreSetup(setup: ProjectSetup) {
    setResolved([]);
    if (!catalog) { pendingSetup.current = setup; setSelection({ ...emptyOrcaSelection }); setProjectSetupWarnings(['Connect your local Orca setup to check the saved profile selections.']); return; }
    pendingSetup.current = null;
    const result = restoreProjectSelection(catalog, setup);
    setSelection(result.selection); setProjectSetupWarnings(result.warnings);
    setProfileRevision(value => value + 1);
  }
  useEffect(() => { if (catalog && pendingSetup.current) restoreSetup(pendingSetup.current); }, [catalog]);

  async function scan(nextApp = appPath, nextConfig = configPath) {
    const sequence = ++scanSequence.current;
    setScanning(true); setError(null); setCatalog(null); setResolved([]);
    try {
      const result = await readOrca<OrcaCatalog>({ action: 'scan', appPath: nextApp, configPath: nextConfig });
      if (sequence !== scanSequence.current) return;
      setAppPath(result.appPath); setConfigPath(result.configPath); setCatalog(result);
      setSelection(current => {
        if (!current.machine) return currentOrcaSelection(result);
        const machine = result.profiles.find(p => p.scope === 'machine' && p.id === current.machine && !p.issue);
        const next = { ...emptyOrcaSelection, machine: machine?.id ?? '' };
        for (const scope of ['filament', 'process'] as const) {
          if (machine && profilesForPrinter(result, scope, machine).some(p => p.id === current[scope] && !p.issue)) next[scope] = current[scope];
        }
        const filament = result.profiles.find(p => p.id === next.filament);
        if (filament?.bedKeys.includes(current.bed) && bedLabels[current.bed]) next.bed = current.bed;
        return next;
      });
    } catch (reason) {
      if (sequence === scanSequence.current) setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      if (sequence === scanSequence.current) setScanning(false);
    }
  }

  useEffect(() => {
    if (!autoScanStarted.current && saved.appPath && saved.configPath) {
      autoScanStarted.current = true;
      void scan(saved.appPath, saved.configPath);
    }
  }, []);

  useEffect(() => {
    if (!catalog) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ appPath: catalog.appPath, configPath: catalog.configPath, selection }));
      setStorageError(null);
    } catch { setStorageError('This setup could not be saved locally. Browser storage may be unavailable.'); }
  }, [catalog, selection]);

  useEffect(() => {
    let cancelled = false;
    setResolved([]); setResolveError(null); setResolving(false);
    if (!catalog) return;
    if (![selection.machine, selection.filament, selection.process].every(Boolean)) return;
    const ids = [...new Set([selection.machine, selection.filament, selection.process, ...extraProfileIds])];
    setResolving(true);
    // Debounce rapid dropdown changes; one read returns all three selected profiles.
    const timer = window.setTimeout(() => {
      readOrca<{ profiles: ResolvedProfile[] }>({ action: 'resolve', appPath: catalog.appPath, configPath: catalog.configPath, ids })
        .then(result => { if (!cancelled) setResolved(result.profiles); })
        .catch(reason => { if (!cancelled) setResolveError(reason instanceof Error ? reason.message : String(reason)); })
        .finally(() => { if (!cancelled) setResolving(false); });
    }, 300);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [catalog, selection.machine, selection.filament, selection.process, profileRevision, JSON.stringify(extraProfileIds)]);

  function choose(scope: keyof OrcaSelection, id: string) {
    pendingSetup.current = null; setProjectSetupWarnings([]);
    setSelection(current => {
      if (current[scope] === id) return current;
      if (scope === 'machine') {
        const printer = catalog?.profiles.find(p => p.id === id);
        const next = { ...current, machine: id };
        for (const kind of ['filament', 'process'] as const) if (!profilesForPrinter(catalog, kind, printer).some(p => p.id === current[kind] && !p.issue)) next[kind] = '';
        if (!catalog?.profiles.find(p => p.id === next.filament)?.bedKeys.includes(current.bed)) next.bed = '';
        return next;
      }
      if (scope === 'filament') return { ...current, filament: id, bed: catalog?.profiles.find(p => p.id === id)?.bedKeys.includes(current.bed) ? current.bed : '' };
      return { ...current, [scope]: id };
    });
  }
  const printer = catalog?.profiles.find(p => p.scope === 'machine' && p.id === selection.machine && !p.issue);
  const filament = catalog?.profiles.find(p => p.scope === 'filament' && p.id === selection.filament && !p.issue);
  const process = catalog?.profiles.find(p => p.scope === 'process' && p.id === selection.process && !p.issue);
  const buildVolume = printer?.buildVolume ?? null;
  const setupIssue = printerExportIssue(printer);
  const ready = !!(!setupIssue && catalog && printer && filament && process && filament.bedKeys.includes(selection.bed)
    && profilesForPrinter(catalog, 'filament', printer).some(p => p.id === filament.id) && profilesForPrinter(catalog, 'process', printer).some(p => p.id === process.id)
    && [selection.machine, selection.filament, selection.process].every(id => resolved.some(p => p.id === id)) && !resolving && !resolveError);
  return { appPath, configPath, catalog, selection, scanning, error, resolved, resolving, resolveError, storageError,
    printer, filament, process, buildVolume, ready, setupIssue, scan, choose, restoreSetup, projectSetupWarnings, orcaVersion, confirmVersion, setExtraProfileIds };
}

const OrcaContext = createContext<ReturnType<typeof useOrcaState> | null>(null);
export function OrcaProvider({ children }: { children: ReactNode }) {
  const value = useOrcaState();
  return <OrcaContext.Provider value={value}>{children}</OrcaContext.Provider>;
}
export function useOrca() {
  const context = useContext(OrcaContext);
  if (!context) throw new Error('Orca setup requires OrcaProvider.');
  return context;
}
