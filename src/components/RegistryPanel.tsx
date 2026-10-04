import { useState, type ChangeEvent } from 'react';
import { useValidation } from './ValidationContext';
export function RegistryPanel() {
  const { registry, registryError, importRegistry, resetRegistry } = useValidation();
  const [message, setMessage] = useState('');
  async function load(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    try { if (file.size > 8 * 1024 * 1024) throw new Error('Registry bundle exceeds 8 MB.'); importRegistry(JSON.parse(await file.text())); setMessage('Registry validated and saved locally. Recheck existing overrides and rerun review.'); }
    catch (e) { setMessage(`Registry was not changed: ${String(e)}`); }
  }
  return <section className="validation-workspace"><h4>Setting knowledge registry</h4><p>{registry ? `${registry.version} · ${registry.entries.length} definitions · ${registry.testOnly ? 'Synthetic preview only' : `Production; Orca versions ${registry.supportedVersions.join(', ')}`}` : registryError}</p>
    <p>The full registry has not been supplied. Import a JSON bundle with metadata and entries when available. Entries carry descriptions, tiers, hard/safe limits, executable constraints, and explicit Orca value formatting. Unsupported rules block changes.</p>
    <label>Import registry bundle<input type="file" accept=".json,application/json" onChange={load}/></label><button onClick={() => { try { resetRegistry(); setMessage('Restored bundled test registry. Existing overrides must be reviewed.'); } catch (e) { setMessage(String(e)); } }}>Restore test registry</button>
    {message && <p role="status">{message}</p>}
    <details><summary>View setting guidance</summary>{registry?.entries.map(entry => <article key={entry.orca_key}><strong>{entry.display_name} · {entry.orca_key}</strong><p>{entry.detailed_description ?? entry.simple_description}</p><small>{entry.evaluation_tier} · {entry.value_type} · {entry.unit ?? 'no unit'} · {entry.orca_format ?? 'test only'}</small><pre>{JSON.stringify({ hardLimits: entry.orca_allowed_range, recommendedLimits: entry.safe_range, dependencies: entry.depends_on, conflicts: entry.conflicts, constraints: entry.constraints }, null, 2)}</pre></article>)}</details>
  </section>;
}
