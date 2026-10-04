import { useState, type FormEvent } from 'react';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { useLocalData } from './LocalDataContext';
import { useProjectFile } from './ProjectFileContext';
import { useOrca } from './OrcaContext';
import { checkFeedback, downloadLocal, failureCategories, photoBytes, readLocalFile, type Feedback, type LibraryRecord } from '../lib/localData';

export function LocalLibrary() {
  const { records, remove, error } = useLocalData();
  const project = useProjectFile();
  const orca = useOrca();
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [since, setSince] = useState('');
  const [active, setActive] = useState<LibraryRecord | null>(null);
  const [report, setReport] = useState<LibraryRecord | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const history = records.filter(r => r.kind === 'history' && (filter === 'all' || (r.feedback?.result ?? 'pending') === filter)
    && (!since || r.date.slice(0, 10) >= since) && JSON.stringify([r.name, r.details.printer, r.details.material, r.details.depth, r.details.analysisMode, r.feedback?.categories]).toLowerCase().includes(search.toLowerCase()));
  async function openExport(record: LibraryRecord) {
    setBusy(true); setStatus('');
    try {
      const data = await readLocalFile(record.id, 'export');
      if (isTauri()) {
        const path = await invoke<string>('restore_history_export', { data: Array.from(data) });
        await invoke('open_in_orca', { appPath: orca.appPath, projectPath: path });
        setStatus('Opened the saved history export in Orca. Review and slice there.');
      } else { downloadLocal(data, `${record.name.replace(/\.[^.]+$/, '')}-autoslicer.3mf`); setStatus('Saved export download requested.'); }
    } catch (e) { setStatus(String(e)); }
    finally { setBusy(false); }
  }
  return <section className="local-library" aria-label="Local project history">
    <h2>Recent editable projects</h2><p>These are local snapshots. Reopening uses Save As so the original file is protected.</p>
    {records.filter(r => r.kind === 'recent').map(r => <article key={r.id}><strong>{r.name}</strong><small>{new Date(r.date).toLocaleString()}</small><button onClick={() => project.openLocal(r)}>Open editable snapshot</button><button onClick={() => { void remove(r.id).catch(e => setStatus(String(e))); }}>Remove from recents</button></article>)}
    {!records.some(r => r.kind === 'recent') && <p>No saved or opened projects yet.</p>}
    <h2>Generated projects</h2><p>Exports, reports, and feedback stay on this device. No automatic learning or AI diagnosis is performed.</p>
    <div className="local-filters"><label>Result<select value={filter} onChange={e => setFilter(e.target.value)}>{['all', 'good', 'bad', 'pending'].map(x => <option key={x}>{x}</option>)}</select></label>
      <label>Search printer, material, failure, depth, or analysis mode<input value={search} onChange={e => setSearch(e.target.value)}/></label><label>Generated since<input type="date" value={since} onChange={e => setSince(e.target.value)}/></label></div>
    {error && <p role="alert">{error}</p>}{status && <p role="status">{status}</p>}
    {!history.length && <p>No matching generated projects. Export a model to create the first record.</p>}
    {history.map(r => <article key={r.id}>
      <h3>{r.name}</h3><p>{new Date(r.date).toLocaleString()} · {String(r.details.printer)} · {String(r.details.material)} · {r.feedback?.result ?? 'Awaiting feedback'}</p>
      <p>{String(r.details.goal || 'No print goal entered')} · {String(r.details.depth)} · {String(r.details.analysisMode)}</p>
      <div className="local-actions"><button disabled={busy} onClick={() => { void openExport(r); }}>{isTauri() ? 'Open saved 3MF in Orca' : 'Download saved 3MF'}</button><button onClick={() => project.openLocal(r)}>Open editable snapshot</button>
        <button onClick={() => setReport(r)}>View settings report</button><button onClick={() => setActive(r)}>Give feedback</button><button onClick={() => { if (window.confirm('Delete this local history record, its files, and feedback photos?')) void remove(r.id).catch(e => setStatus(String(e))); }}>Delete record</button></div>
    </article>)}
    {report && <div className="mock-modal-backdrop"><section className="mock-modal local-report" role="dialog" aria-modal="true" aria-label="Settings report"><h2>{report.name} — settings report</h2><p>Saved at export time. Unknown setting values remain in the 3MF; the report lists their keys only. Credits, tokens, and AI models are unavailable in offline mode.</p>
      <pre>{JSON.stringify(report.details, null, 2)}</pre><button onClick={() => downloadLocal(new TextEncoder().encode(JSON.stringify(report.details, null, 2)), 'autoslicer-report.json', 'application/json')}>Download report</button><button onClick={() => setReport(null)}>Close report</button></section></div>}
    {active && <FeedbackForm record={records.find(r => r.id === active.id) ?? active} onClose={() => setActive(null)}/>}
  </section>;
}
function FeedbackForm({ record, onClose }: { record: LibraryRecord; onClose: () => void }) {
  const { put, preferences } = useLocalData();
  const [feedback, setFeedback] = useState<Feedback>(record.feedback ?? { result: 'good', categories: [], tags: [], severity: 'minor', timing: '', cause: '', description: '', photoAnalysisRequested: false, photoNames: [], learningType: 'uncertain', savedAt: new Date().toISOString() });
  const [photos, setPhotos] = useState<File[]>([]);
  const [lesson, setLesson] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      if (photos.length > 5) throw new Error('Choose at most five photos.');
      const attachments: Record<string, Uint8Array> = {};
      for (let i = 0; i < photos.length; i++) attachments[`photo-${i}`] = await photoBytes(photos[i]);
      const next = checkFeedback({ ...feedback, savedAt: new Date().toISOString(), photoAnalysisRequested: preferences.photoAnalysis && feedback.photoAnalysisRequested,
        photoNames: photos.length ? photos.map(f => f.name.slice(0, 200)) : feedback.photoNames });
      await put({ ...record, feedback: next }, attachments);
      onClose();
    } catch (e) { setError(String(e)); } finally { setBusy(false); }
  }
  async function keepLesson() {
    try {
      if (!lesson.trim() || lesson.length > 4096) throw new Error('Enter a local lesson under 4096 characters.');
      await put({ id: crypto.randomUUID(), kind: 'lesson', name: record.name, date: new Date().toISOString(), details: { source: record.id, printer: record.details.printer, material: record.details.material }, lesson: lesson.trim(), enabled: true });
      setLesson(''); setError('Local lesson saved. Review or edit it in Learned Preferences.');
    } catch (e) { setError(String(e)); }
  }
  return <div className="mock-modal-backdrop"><section className="mock-modal local-feedback" role="dialog" aria-modal="true" aria-label="Print feedback"><h2>Print feedback — {record.name}</h2><form onSubmit={save}>
    <label>Result<select value={feedback.result} onChange={e => setFeedback({ ...feedback, result: e.target.value as Feedback['result'] })}><option value="good">Good</option><option value="bad">Bad</option></select></label>
    {feedback.result === 'bad' && <fieldset><legend>Failure categories (select all that apply)</legend>{failureCategories.map(category => <label key={category}><input type="checkbox" checked={feedback.categories.includes(category)} onChange={e => setFeedback({ ...feedback, categories: e.target.checked ? [...feedback.categories, category] : feedback.categories.filter(x => x !== category) })}/>{category}</label>)}</fieldset>}
    <label>{feedback.result === 'good' ? 'Positive tags' : 'Detailed failure tags'} (comma separated)<input maxLength={4096} value={feedback.tags.join(', ')} onChange={e => setFeedback({ ...feedback, tags: e.target.value.split(',').map(x => x.trim()).filter(Boolean) })}/></label>
    <label>Severity<select value={feedback.severity} onChange={e => setFeedback({ ...feedback, severity: e.target.value as Feedback['severity'] })}>{['minor', 'moderate', 'severe'].map(x => <option key={x}>{x}</option>)}</select></label>
    <label>When did it happen?<input maxLength={4096} value={feedback.timing} onChange={e => setFeedback({ ...feedback, timing: e.target.value })}/></label>
    <label>Likely cause (your assessment)<input maxLength={4096} value={feedback.cause} onChange={e => setFeedback({ ...feedback, cause: e.target.value })}/></label>
    <label>Description<textarea maxLength={4096} value={feedback.description} onChange={e => setFeedback({ ...feedback, description: e.target.value })}/></label>
    <label>Learning classification (your assessment)<select value={feedback.learningType} onChange={e => setFeedback({ ...feedback, learningType: e.target.value as Feedback['learningType'] })}><option value="uncertain">Needs review / Uncertain</option><option value="local">Local user setup</option><option value="logic-candidate">Possible general logic error — stored locally</option></select></label>
    <label>Optional photos — local only, five maximum<input type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={e => setPhotos(Array.from(e.target.files ?? []))}/></label>
    <p>Saved photos: {feedback.photoNames.join(', ') || 'None'}. New selections replace the saved photos.</p>
    {feedback.photoNames.map((name, i) => <button type="button" key={i} onClick={() => { void readLocalFile(record.id, `photo-${i}`).then(bytes => downloadLocal(bytes, name)).catch(e => setError(String(e))); }}>Download local photo {i + 1}</button>)}
    <label><input type="checkbox" disabled={!preferences.photoAnalysis} checked={feedback.photoAnalysisRequested} onChange={e => setFeedback({ ...feedback, photoAnalysisRequested: e.target.checked })}/>Request future AI analysis of these photos — unavailable; no upload occurs</label>
    {error && <p role="status">{error}</p>}<button disabled={busy} type="submit">Save feedback locally</button><button disabled={busy} type="button" onClick={onClose}>Cancel</button>
  </form><label>Optional lesson to keep locally<textarea maxLength={4096} value={lesson} onChange={e => setLesson(e.target.value)}/></label><button disabled={busy || !lesson.trim()} onClick={() => { void keepLesson(); }}>Keep this local lesson</button><p>Lessons are user-written context. They never change settings automatically.</p></section></div>;
}

export function LocalLessons() {
  const { records, put, remove, preferences, updatePreferences } = useLocalData();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  return <section className="local-library"><label><input type="checkbox" checked={preferences.useLessons} onChange={e => updatePreferences({ useLessons: e.target.checked })}/>Include enabled local lessons in future recommendation context</label>
    <p>These are your saved notes, not AI-inferred conclusions. They cannot override exact Manual Overrides.</p>
    <label>New local lesson<textarea value={draft} maxLength={4096} onChange={e => setDraft(e.target.value)}/></label><button disabled={!draft.trim()} onClick={() => { void put({ id: crypto.randomUUID(), kind: 'lesson', name: 'User preference', date: new Date().toISOString(), details: {}, lesson: draft.trim(), enabled: true }).then(() => setDraft('')).catch(e => setError(String(e))); }}>Keep lesson</button>
    {error && <p role="alert">{error}</p>}{records.filter(r => r.kind === 'lesson').map(r => <article key={r.id}><strong>{r.name}</strong><textarea aria-label="Edit local lesson" defaultValue={r.lesson} maxLength={4096} onBlur={e => { if (e.target.value.trim()) void put({ ...r, lesson: e.target.value.trim() }).catch(e => setError(String(e))); }}/><label><input type="checkbox" checked={r.enabled} onChange={e => { void put({ ...r, enabled: e.target.checked }).catch(e => setError(String(e))); }}/>Keep enabled</label><button onClick={() => { void remove(r.id).catch(e => setError(String(e))); }}>Delete lesson</button></article>)}
  </section>;
}
