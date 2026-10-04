import { Modal } from './Modal';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { checkPreferences, defaultPreferences, listRecords, putRecord, deleteRecord, policyVersion, type Preferences, type LibraryRecord } from '../lib/localData';
type LocalState = { preferences: Preferences; updatePreferences: (change: Partial<Preferences>) => void;
  records: LibraryRecord[]; ready: boolean; error: string; put: (record: LibraryRecord, files?: Record<string, Uint8Array>) => Promise<void>; remove: (id: string) => Promise<void> };
const Context = createContext<LocalState | null>(null);
export function LocalDataProvider({ children }: { children: ReactNode }) {
  const [error, setError] = useState('');
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [records, setRecords] = useState<LibraryRecord[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    try { const raw = localStorage.getItem('autoslicer-preferences-v1'); if (raw) setPreferences(checkPreferences(JSON.parse(raw))); }
    catch (e) { setError(String(e)); }
    void listRecords().then(values => { if (active) setRecords(values); }).catch(e => { if (active) setError(String(e)); }).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  function updatePreferences(change: Partial<Preferences>) {
    const next = checkPreferences({ ...preferences, ...change });
    try { localStorage.setItem('autoslicer-preferences-v1', JSON.stringify(next)); setPreferences(next); }
    catch { setError('Preferences could not be saved. No consent or choice was changed.'); }
  }
  async function put(record: LibraryRecord, files?: Record<string, Uint8Array>) {
    await putRecord(record, files); setRecords(current => [record, ...current.filter(value => value.id !== record.id)].sort((a, b) => b.date.localeCompare(a.date)));
  }
  async function remove(id: string) {
    if (isTauri() && records.some(r => r.id === id && r.kind === 'history')) await invoke('delete_history_export', { id });
    await deleteRecord(id); setRecords(current => current.filter(value => value.id !== id));
  }
  return <Context.Provider value={{ preferences, updatePreferences, records, ready, error, put, remove }}>{children}</Context.Provider>;
}
export function useLocalData() { const state = useContext(Context); if (!state) throw new Error('LocalDataProvider is required.'); return state; }
export function PrivacyControls({ setup = false }: { setup?: boolean }) {
  const { preferences: p, updatePreferences, error } = useLocalData();
  return <section className="validation-workspace" aria-label="Privacy and AI data use">
    <p>AutoSlicer currently works on this device using offline mock recommendations. Models, prompts, profiles, feedback, and photos are stored locally. No AI provider, upload, or payment service is connected.</p>
    <label>Model analysis mode<select value={p.analysisMode} onChange={e => updatePreferences({ analysisMode: e.target.value as Preferences['analysisMode'] })}>
      <option value="full">Full Model AI Analysis — Best Results</option><option value="summary">Text Summary Only — More Private</option></select></label>
    <p>{p.analysisMode === 'full' ? 'Future cloud analysis could use model files, rendered views, and model details. Uploads require separate explicit permission when that feature is available.' : 'Your original model stays local. Future cloud analysis could receive a text summary, prompts, and selected settings, with your explicit permission.'}</p>
    {(['photoAnalysis', 'shareLogicErrors', 'shareFeedback'] as const).map((key, i) => <label className="validation-checkbox" key={key}>
      <input type="checkbox" checked={p[key]} onChange={e => updatePreferences({ [key]: e.target.checked })}/>
      {['Allow future photo analysis (individual photos still need permission)', 'Allow future anonymous AI logic error sharing', 'Allow future anonymous feedback sharing'][i]} — unavailable; preference only</label>)}
    <p>Photo analysis and sharing are off by default. These choices enable no network traffic. Local files are not encrypted; use your operating system account to protect this device. API key saving is unavailable.</p>
    {error && <p role="alert">{error}</p>}
    {setup ? <button type="button" onClick={() => updatePreferences({ consentVersion: policyVersion, consentAt: new Date().toISOString() })}>I agree to Privacy & AI Data Use</button>
      : <><p>Agreement: {p.consentVersion === policyVersion ? `Accepted ${p.consentAt}` : 'Not accepted'}</p><button type="button" onClick={() => updatePreferences({ consentVersion: '', consentAt: '' })}>Withdraw agreement</button></>}
  </section>;
}
export function PrivacyGate({ children }: { children: ReactNode }) {
  const { preferences, ready } = useLocalData();
  const [entered, setEntered] = useState(false);
  const accepted = preferences.consentVersion === policyVersion;
  useEffect(() => { if (accepted) setEntered(true); }, [accepted]);
  if (!ready) return <main className="local-setup"><p>Reading local AutoSlicer data…</p></main>;
  if (!accepted && !entered) return <main className="local-setup"><h1>Welcome to AutoSlicer</h1><h2>Privacy & AI Data Use</h2><PrivacyControls setup/></main>;
  return <><div className="consent-workspace" {...(!accepted ? { inert: '' } : {})}>{children}</div>
    {!accepted && <Modal label="Review privacy agreement"><section className="mock-modal local-report"><header className="mock-modal__header"><h2>Privacy agreement withdrawn</h2></header><div className="mock-modal__body"><p>Your current project is retained. Review the choices to resume.</p><PrivacyControls setup/></div></section></Modal>}</>;
}
