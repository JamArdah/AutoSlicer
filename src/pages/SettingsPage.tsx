import { useState, type ReactNode } from 'react';
import { OrcaSetupPanel } from '../components/OrcaSetupPanel';
import { ManualOverridesEditor } from '../components/ManualOverridesEditor';
import { RecommendationReview } from '../components/RecommendationReview';
import { RegistryPanel } from '../components/RegistryPanel';
import { useLocalData, PrivacyControls } from '../components/LocalDataContext';
import { LocalLessons } from '../components/LocalLibrary';
import { downloadLocal } from '../lib/localData';
import { settingsCategories, settingsOptimizationGoals, settingsRoutingGroups } from '../data/mock';
import type { AppTheme } from '../types';
import { canonicalGoal, goalNames } from '../lib/workflow';
type Section = typeof settingsCategories[number]['id'];
function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className="settings-card"><h4>{title}</h4><div className="settings-card__body">{children}</div></section>;
}
export function SettingsPage({ theme, onThemeChange }: { theme: AppTheme; onThemeChange: (theme: AppTheme) => void }) {
  const [active, setActive] = useState<Section>('general');
  const { preferences: p, updatePreferences, records, remove } = useLocalData();
  const [status, setStatus] = useState('');
  async function clear(kind: 'history' | 'recent' | 'lesson') {
    if (!window.confirm(`Delete all local ${kind} records and their stored files?`)) return;
    try { for (const r of records.filter(r => r.kind === kind)) await remove(r.id); setStatus('Local records deleted.'); } catch (e) { setStatus(String(e)); }
  }
  let content: ReactNode;
  switch (active) {
    case 'orca': content = <OrcaSetupPanel/>; break;
    case 'privacy-data': content = <Card title="Privacy & AI Data Use"><PrivacyControls/></Card>; break;
    case 'manual-overrides': content = <><Card title="Exact Manual Overrides"><ManualOverridesEditor/></Card><Card title="Offline recommendation review"><RecommendationReview/></Card></>; break;
    case 'optimization-defaults': content = <><Card title="Default goals"><div className="settings-toggle-grid">{goalNames.map(goal => <label key={goal}><input type="checkbox" checked={p.defaultGoals.map(canonicalGoal).includes(goal)} onChange={e => updatePreferences({ defaultGoals: e.target.checked ? [...p.defaultGoals.filter(x => canonicalGoal(x) !== goal), goal] : p.defaultGoals.filter(x => canonicalGoal(x) !== goal) })}/>{goal}</label>)}</div></Card>
      <Card title="Default choices"><label><input type="checkbox" checked={p.defaultDeep} onChange={e => updatePreferences({ defaultDeep: e.target.checked })}/>Use Deep offline review for new projects</label><p>Defaults apply to new model imports. Saved project choices and exact Manual Overrides are retained.</p></Card></>; break;
    case 'history-feedback': content = <><Card title="Recovery and local history"><label><input type="checkbox" checked={p.autosave} onChange={e => updatePreferences({ autosave: e.target.checked })}/>Autosave unsaved work to a separate local recovery copy</label><p>Exports, reports, feedback, and optional photos stay on this device. Recovery never overwrites your saved project file.</p>
      <div className="settings-action-row"><button onClick={() => { void clear('history'); }}>Clear local history</button><button onClick={() => { void clear('recent'); }}>Clear recent projects</button><button onClick={() => { void clear('lesson'); }}>Clear local lessons</button><button onClick={() => downloadLocal(new TextEncoder().encode(JSON.stringify(records.filter(r => r.kind === 'history'), null, 2)), 'autoslicer-history.json', 'application/json')}>Export history metadata</button></div>{status && <p role="status">{status}</p>}</Card><Card title="Local lessons"><LocalLessons/></Card></>; break;
    case 'advanced': content = <><Card title="Registry manager"><RegistryPanel/></Card><Card title="MVP boundaries"><p>Cloud uploads, API key storage, billing, and printer communication are disabled. Export supports one plate with single or multiple filaments and nozzles. Painted sub-triangles are retained for Orca; the viewer shows part base colors. The full setting registry has not been supplied.</p></Card></>; break;
    case 'ai-routing': content = <><Card title="AI mode"><p>Offline MockProvider only. Managed cloud, Bring Your Own Key, and future local model providers are unavailable placeholders.</p></Card><Card title="Future routing placeholders">{settingsRoutingGroups.map(group => <section key={group.title}><h4>{group.title}</h4>{group.rows.map(([label, value]) => <p key={label}>{label}: {value}</p>)}</section>)}</Card></>; break;
    case 'credits': content = <Card title="AutoSlicer Credits"><p>Billing and credits are placeholders. No prices, final credit allowance, or usage balance have been assigned. No payment processing is connected.</p><p>Future plan placeholders: Free Trial, Basic, Pro, Max; monthly allowance and extra credit packs.</p></Card>; break;
    default: content = <><Card title="Appearance"><label>Theme<select value={theme} onChange={e => onThemeChange(e.target.value === 'light' ? 'light' : 'dark')}><option value="dark">Dark</option><option value="light">Light</option></select></label><button onClick={() => onThemeChange('dark')}>Reset appearance</button></Card><Card title="Project safety"><p>Use File → Save As to choose a destination. Unsaved changes require Save, Discard, or Cancel before replacing work. Reopened local snapshots require Save As to protect the original file.</p></Card></>;
  }
  return <section className="settings-workspace" aria-label="Settings workspace"><header className="settings-workspace__header"><h2>Settings</h2><p>Local preferences, privacy, and offline workflow.</p></header><div className="settings-page"><nav className="settings-page__nav" aria-label="Settings categories">{settingsCategories.map(category => <button key={category.id} className={active === category.id ? 'is-active' : ''} onClick={() => setActive(category.id)}>{category.label}</button>)}</nav><div className="settings-page__content"><header className="settings-section-heading"><h3>{settingsCategories.find(c => c.id === active)?.label}</h3></header>{content}</div></div></section>;
}
