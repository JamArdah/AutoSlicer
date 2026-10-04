import { useState, type FormEvent } from 'react';
import { useValidation } from './ValidationContext';
import { parseManualValue, validateSetting } from '../lib/settingValidation';
import { useModelProject } from './ModelProjectContext';

export function ManualOverridesEditor() {
  const { registry, registryError, storageError, printerSettings, overrides, saveOverride, removeOverride } = useValidation();
  const { importedModel } = useModelProject();
  const [key, setKey] = useState(registry?.entries[0]?.orca_key ?? '');
  const [raw, setRaw] = useState('');
  const [acknowledge, setAcknowledge] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const entry = registry?.byKey.get(key);
  let errors: string[] = [], warnings: string[] = [];
  if (entry && raw.trim()) {
    try { const result = validateSetting(entry, parseManualValue(entry, raw), printerSettings); errors = result.errors; warnings = result.warnings; }
    catch (reason) { errors = [reason instanceof Error ? reason.message : 'Invalid exact value.']; }
    if (errors.length) warnings = [];
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    try { saveOverride(key, raw, acknowledge); setMessage('Exact override saved locally. MockProvider cannot change it.'); setError(''); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save.'); setMessage(''); }
  }

  if (!registry) return <p role="alert">Registry unavailable: {registryError}</p>;
  return <section className="validation-workspace" aria-label="Validated Manual Overrides">
    <p>{registry.testOnly ? 'Test registry only. These exact values affect the mock preview and never enter a real Orca export.' : 'Production registry. Exact values are protected and revalidated when Apply validated changes is enabled in the export dialog.'}</p>
    <p>Overrides belong to this project. Use Save Project to keep them; new model imports start with none.</p>
    {!importedModel && <p role="status">Import a model before adding project overrides.</p>}
    {storageError && <p role="alert">{storageError}</p>}
    <form className="manual-override-form" onSubmit={submit}>
      <label>Registered setting<select aria-label="Registered setting" value={key} onChange={event => {
        setKey(event.target.value); setRaw(''); setAcknowledge(false); setError(''); setMessage('');
      }}>{registry.entries.map(item => <option key={item.orca_key} value={item.orca_key}>{item.display_name} · {item.evaluation_tier}</option>)}</select></label>
      <p>{entry?.simple_description} {entry?.value_type === 'boolean' ? 'Use true/enabled or false/disabled.' : entry?.value_type === 'percent' ? 'Enter a number or percentage, such as 25%.' : ''}</p>
      <label>Exact manual value<input aria-label="Exact manual value" required maxLength={4096} value={raw} onChange={event => {
        setRaw(event.target.value); setAcknowledge(false); setMessage(''); setError('');
      }}/></label>
      {errors.map(text => <p className="project-export__error" role="alert" key={text}>{text}</p>)}
      {warnings.map(text => <p className="validation-warning" key={text}>{text}</p>)}
      {warnings.length > 0 && <label className="validation-checkbox"><input type="checkbox" checked={acknowledge} onChange={event => setAcknowledge(event.target.checked)}/>I understand this exact value is risky.</label>}
      <button className="mock-modal__button" type="submit" disabled={!importedModel || !raw.trim() || errors.length > 0 || (warnings.length > 0 && !acknowledge)}>Save exact override</button>
    </form>
    {error && <p className="project-export__error" role="alert">{error}</p>}
    {message && <p role="status">{message}</p>}
    <h4>Saved {registry.testOnly ? 'synthetic preview' : 'Manual'} Overrides</h4>
    {!overrides.length && <p>No Manual Overrides have been saved. No values are locked by default.</p>}
    {overrides.map(override => {
      const definition = registry.byKey.get(override.key);
      const result = definition ? validateSetting(definition, override.value, printerSettings) : null;
      return <article className="validation-override" key={override.key}>
        <strong>{definition?.display_name ?? override.key}</strong><span>{override.raw}</span>
        <small>Protected · {definition?.evaluation_tier ?? 'unknown'}</small>
        {result && !result.valid && <p role="alert">{result.errors.join(' ')} Fix or remove this override before running.</p>}
        {result?.warnings.map(warning => <p className="validation-warning" key={warning}>{warning}</p>)}
        <div><button type="button" onClick={() => { setKey(override.key); setRaw(override.raw); setAcknowledge(false); setMessage(''); setError(''); }}>Edit exact value</button>
          <button type="button" onClick={() => { try { removeOverride(override.key); setError(''); setMessage('Override removed.'); } catch (reason) { setError(String(reason)); } }}>Remove override</button></div>
      </article>;
    })}
    <small>Registry version {registry.version}; {registry.entries.length} {registry.testOnly ? 'synthetic' : 'production'} definitions. Unknown Orca values stay unchanged.</small>
  </section>;
}
