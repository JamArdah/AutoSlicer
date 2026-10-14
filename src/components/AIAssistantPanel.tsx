import { useState } from 'react';
import { Check, RotateCcw, Sparkles, Upload, X } from 'lucide-react';
import { useValidation } from './ValidationContext';
import { ManualOverridesEditor } from './ManualOverridesEditor';
import { AutoSlicerLogo } from './AutoSlicerLogo';
import { PromptBox } from './controls';
import { useModelProject } from './ModelProjectContext';
import { useProjectFile } from './ProjectFileContext';
import { useMockUI } from './MockUI';
import { useOrca } from './OrcaContext';
import { useFilaments } from './FilamentContext';
import { useProjectExport } from './ProjectExportContext';
import { bedLabels } from '../lib/orca';
import { ModelAnalysisPanel } from './ModelAnalysisPanel';
import { canonicalGoal, goalNames, missingRequirements, recommendationDescription, type RequirementKey } from '../lib/workflow';

type Preset = { label: string; prompt: string };
const presetKey = 'autoslicer-custom-presets-v1';
function readPresets(): Preset[] {
  try {
    const value = JSON.parse(localStorage.getItem(presetKey) ?? '[]');
    if (Array.isArray(value) && value.length <= 100 && value.every(p => typeof p?.label === 'string' && p.label.length <= 100 && typeof p.prompt === 'string' && p.prompt.length <= 4096)) return value;
  } catch { /* Invalid preferences do not block opening the project. */ }
  return [];
}
const questions: Record<RequirementKey, string> = {
  purpose: 'What is this part for?', priority: 'What matters most: detail, strength, fit, speed, or reliability?',
  material: 'Which material will you use? Select its profile in Orca setup.', supports: 'Are supports allowed? Which faces must stay clean?'
};

export function AIAssistantPanel() {
  const model = useModelProject();
  const { importedModel, inputs, setInputs, importStatus } = model;
  const orca = useOrca(); const colors = useFilaments();
  const validation = useValidation();
  const project = useProjectFile();
  const { openExport } = useProjectExport();
  const { showToast, openModal, showOptimizationComplete } = useMockUI();
  const [customPresets, setCustomPresets] = useState(readPresets);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [error, setError] = useState('');
  const material = colors.filaments.map(s => s.profile.material.join(', ') || s.profile.name).join(' / ');
  const missing = missingRequirements(inputs, material);
  const next = inputs.description ? missing[0] : undefined;
  const freshReview = validation.review?.fingerprint === validation.fingerprint ? validation.review : null;
  const state = !importedModel ? 'Upload model' : !inputs.orientationConfirmed ? 'Confirm orientation' : !inputs.description ? 'Describe your print' : missing.length ? 'A few more details' : !colors.ready ? 'Finish Orca setup' : freshReview ? 'Review ready' : 'Ready for offline review';

  function submit() {
    const text = inputs.prompt.trim();
    if (!text) return;
    if (!importedModel || !inputs.orientationConfirmed) { showToast('Import a model and confirm its orientation first.', 'warn'); return; }
    if (next) {
      if (text.length > 4096) { setError('Keep each answer under 4,096 characters.'); return; }
      setInputs(current => ({ ...current, prompt: '', answers: { ...current.answers, [next]: text } }));
    } else setInputs(current => ({ ...current, prompt: '', description: text, answers: {}, safeDefaultsAccepted: false }));
    setError('');
  }
  function begin() {
    if (!colors.ready || missing.length || !inputs.orientationConfirmed) { showToast('Complete the listed setup steps first.', 'warn'); return; }
    try {
      const customContext = customPresets.filter(p => inputs.selectedPresets.includes(p.label)).map(p => p.prompt).join('; ');
      validation.runMock(recommendationDescription(inputs, material) + '\n' + customContext, inputs.aiPassType !== 'Standard Optimization', inputs.selectedPresets.map(canonicalGoal).includes('Best Surface Finish') ? ['surface_quality_priority'] : []);
      showOptimizationComplete(); setError('');
    } catch (e) { setError(String(e)); }
  }
  function chooseGoal(label: string) {
    setInputs(current => ({ ...current, selectedPresets: current.selectedPresets.map(canonicalGoal).includes(label) ? current.selectedPresets.filter(p => canonicalGoal(p) !== label) : [...current.selectedPresets, label] }));
  }
  function savePresets(next: Preset[]) {
    try { localStorage.setItem(presetKey, JSON.stringify(next)); setCustomPresets(next); }
    catch { showToast('Custom presets could not be saved. Check local storage.', 'warn'); }
  }
  function addPreset() {
    openModal({ title: 'Add optimization preset', actions: [], body: <PresetForm onSave={preset => {
      if (customPresets.length >= 100) throw new Error('Remove a custom preset before adding more.');
      if (goalNames.some(name => name.toLowerCase() === preset.label.toLowerCase()) || customPresets.some(p => p.label.toLowerCase() === preset.label.toLowerCase())) throw new Error('Choose a unique preset name.');
      localStorage.setItem(presetKey, JSON.stringify([...customPresets, preset])); setCustomPresets([...customPresets, preset]);
      showToast('Custom preset saved on this device.', 'ok');
    }}/> });
  }
  return <aside className="ai-panel" aria-label="Project preparation assistant">
    <div className="ai-panel__top"><div className="ai-orb"><AutoSlicerLogo size={70}/></div><div><h1>AutoSlicer</h1><p className="ai-model-label">Offline MockProvider</p></div></div>
    <div className="ai-panel__scroll">
      <section className="ai-flow-card">
        <header className="ai-step-header"><span>Prepare your print</span><h2>{state}</h2></header>
        {!importedModel ? <div className="ai-step-body"><p>Import an STL or 3MF model to start. Files stay on this device.</p><p>Orca 3MF imports retain part colors, painted colors and supported color-by-height assignments. Select local filament profiles and nozzles in Orca setup. Original print settings are replaced by your chosen presets. STL coordinates are treated as millimeters.</p><small>Up to 64 MB and 500,000 triangles.</small><button className="ai-primary-action" disabled={importStatus === 'loading'} onClick={project.importModel}><Upload size={14}/>{importStatus === 'loading' ? 'Reading model…' : 'Upload model'}</button></div> : !inputs.orientationConfirmed ? <div className="ai-step-body"><p>Use Move, Rotate, Scale, or Basic lay-flat. Confirm again after changing the transform.</p><button className="ai-primary-action" onClick={() => setInputs(current => ({ ...current, orientationConfirmed: true }))}>I finished orienting the model</button></div> : <div className="ai-step-body">
          {!inputs.description ? <p>Tell me what the part is for and what matters most. You can submit immediately.</p> : <><p className="assistant-description">{inputs.description}</p>{next && <p className="ai-followup-question"><strong>{questions[next]}</strong><small>Reply below. Any clear answer is accepted.</small></p>}</>}
          {!!missing.length && !!inputs.description && <button className="ai-primary-action" onClick={() => openModal({ title: 'Review default assumptions', body: <><p>Keep your description and answers. For an unanswered priority, use balanced reliability. Supports may be used only when needed. No load or dimensional-fit requirement is assumed.</p><p>Material always comes from the selected Orca filament profile. Review its suitability yourself.</p></>, actions: [{ label: 'Cancel' }, { label: 'Accept these defaults', onClick: () => setInputs(current => ({ ...current, safeDefaultsAccepted: true })) }] })}>Review safe defaults…</button>}
          {inputs.safeDefaultsAccepted && <p className="orca-warning">Defaults agreed: balanced reliability; supports only when needed; no assumed load or fit requirement.</p>}
          {!missing.length && inputs.description && <>
            <dl className="assistant-summary"><dt>Model</dt><dd>{importedModel.fileName}</dd><dt>Dimensions</dt><dd>{importedModel.dimensionsMm.map(n => Number(n.toFixed(2))).join(' × ')} mm</dd><dt>Printer</dt><dd>{orca.printer?.name || 'Not selected'}</dd><dt>Nozzle</dt><dd>{orca.printer?.nozzleDiameters.join(', ') || 'Not selected'} mm</dd><dt>Filament</dt><dd>{colors.filaments.map((s,i) => `${i+1}: ${s.profile.name} → nozzle ${s.tool}`).join('; ') || 'Not selected'}</dd><dt>Process</dt><dd>{orca.process?.name || 'Not selected'}</dd><dt>Bed</dt><dd>{bedLabels[orca.selection.bed] || 'Not selected'}</dd></dl>
            {!colors.ready && <><p className="orca-warning">{colors.issues[0] || orca.setupIssue || (orca.resolving ? 'Loading your selected profile values…' : 'Choose a compatible filament, process, and bed in Orca setup.')}</p><button className="ai-primary-action" onClick={() => { window.location.hash = 'connect-orca'; }}>Finish Orca setup</button></>}
            {colors.ready && <button className="ai-primary-action" onClick={freshReview ? () => showOptimizationComplete() : begin}>{freshReview ? 'Reopen recommendation review' : 'Begin Print Setting Optimization'}</button>}
            {freshReview && <><p>Offline review complete. {validation.registry?.testOnly ? 'Synthetic test recommendations are preview-only.' : 'Review accepted changes before enabling them at export.'}</p><button className="ai-primary-action" onClick={() => openExport()}>Export 3MF…</button></>}
          </>}
          {inputs.description && <button className="assistant-link" onClick={() => setInputs(current => ({ ...current, prompt: current.description, description: '', answers: {}, safeDefaultsAccepted: false }))}><RotateCcw size={12}/>Edit print description</button>}
        </div>}
      </section>
      {importedModel && <section className="ai-flow-card"><label>Orientation preference<select value={inputs.orientationPreference ?? 'keep'} onChange={e => setInputs(current => ({ ...current, orientationPreference: e.target.value === 'allow' ? 'allow' : 'keep' }))}><option value="keep">Keep my orientation</option><option value="allow">Let AI choose when available</option></select></label><p>{inputs.orientationPreference === 'allow' ? 'Permission is saved for future orientation recommendations. Offline mock mode keeps your current placement; it does not choose an orientation.' : 'Future recommendations must preserve your orientation. You can still rotate the model manually.'}</p><ModelAnalysisPanel /></section>}
      {error && <p className="orca-error" role="alert">{error}</p>}{model.importError && <p className="orca-error" role="alert">{model.importError}</p>}
      {inputs.description && <section className="ai-flow-card"><h3>Print context</h3><p>Material: {material || 'Choose the actual filament in Orca setup'}</p>{Object.entries(inputs.answers).map(([key, answer]) => <p key={key}><strong>{key}:</strong> {answer}</p>)}{validation.overrides.length > 0 && <p>{validation.overrides.length} exact Manual Overrides saved.</p>}</section>}
      <p className="assistant-footnote">Save Project keeps editable work in .autoslicer. Export 3MF creates a separate Orca project. Review, slice, and print in OrcaSlicer.</p>
    </div>
    <div className="ai-panel__prompt">
      {inputs.selectedPresets.length > 0 && <div className="prompt-context-row">{inputs.selectedPresets.map(label => <button className="prompt-context-chip prompt-context-chip--preset" key={label} onClick={() => chooseGoal(canonicalGoal(label))}>{canonicalGoal(label)}<X size={12}/></button>)}</div>}
      {optionsOpen && <div className="assistant-options"><h3>Print goals</h3><div className="assistant-goals">{[...goalNames, ...customPresets.map(p => p.label)].map(label => <button key={label} className={inputs.selectedPresets.map(canonicalGoal).includes(label) ? 'is-selected' : ''} onClick={() => chooseGoal(label)}>{inputs.selectedPresets.map(canonicalGoal).includes(label) && <Check size={12}/>} {label}</button>)}</div>
        <button onClick={addPreset}>Add custom preset…</button>
        {customPresets.length > 0 && <details><summary>Manage custom presets</summary>{customPresets.map(p => <p key={p.label}>{p.label}<button aria-label={`Delete ${p.label}`} onClick={() => { savePresets(customPresets.filter(x => x.label !== p.label)); setInputs(current => ({ ...current, selectedPresets: current.selectedPresets.filter(x => x !== p.label) })); }}>Remove</button></p>)}</details>}
        <label>Offline review depth<select value={inputs.aiPassType} onChange={e => setInputs(current => ({ ...current, aiPassType: e.target.value as typeof current.aiPassType }))}><option>Standard Optimization</option><option>Deep Pass</option><option disabled>Premium Deep Pass</option></select></label>
        <button onClick={() => openModal({ title: 'Exact Manual Overrides', body: <ManualOverridesEditor/> })}>Manual Overrides…</button><button onClick={() => setOptionsOpen(false)}>Close options</button></div>}
      <PromptBox value={inputs.prompt} onChange={prompt => setInputs(current => ({ ...current, prompt }))} onSubmit={submit} onAttach={() => setOptionsOpen(v => !v)} placeholder={next ? 'Reply to the question above' : 'Describe what this print is for…'}/><small>Mock mode · no AI calls or credits used</small>
    </div>
  </aside>;
}

function PresetForm({ onSave }: { onSave: (preset: Preset) => void }) {
  const [label, setLabel] = useState(''); const [prompt, setPrompt] = useState(''); const [error, setError] = useState('');
  const { closeModal } = useMockUI();
  return <form className="preset-form" onSubmit={e => { e.preventDefault(); try { onSave({ label: label.trim(), prompt: prompt.trim() }); closeModal(); } catch (error) { setError(String(error)); } }}>
    <label>Name<input required maxLength={100} value={label} onChange={e => setLabel(e.target.value)}/></label><label>Goal instructions<textarea required maxLength={4096} value={prompt} onChange={e => setPrompt(e.target.value)}/></label>{error && <p role="alert">{error}</p>}<button type="submit" disabled={!label.trim() || !prompt.trim()}><Sparkles size={14}/>Save preset</button>
  </form>;
}
