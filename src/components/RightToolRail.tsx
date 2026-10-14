import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { rightTools } from '../data/mock';
import { defaultModelTransform, type ModelTransform } from '../lib/modelImport';
import { useModelProject } from './ModelProjectContext';

const faceRotations: [number, number, number][] = [[0, 0, 0], [180, 0, 0], [0, 90, 0], [0, -90, 0], [90, 0, 0], [-90, 0, 0]];

export function RightToolRail() {
  const { importedModel, updateTransform, undoTransform, redoTransform, canUndo, canRedo, importStatus, activeTool, setActiveTool, uniformScale, setUniformScale } = useModelProject();
  const [values, setValues] = useState(['0', '0', '0']);
  const [face, setFace] = useState('0');
  const [error, setError] = useState('');
  const field = activeTool === 'Move' ? 'position' : activeTool === 'Scale' ? 'scale' : 'rotation';
  const unit = activeTool === 'Move' ? 'mm' : activeTool === 'Scale' ? '%' : '°';
  const enabled = !!importedModel && importStatus !== 'loading';

  useEffect(() => {
    setValues((importedModel?.transform[field] ?? defaultModelTransform()[field]).map(value => String(Number(value.toFixed(4)))));
    setError('');
  }, [activeTool, importedModel, field]);

  function apply(transform: ModelTransform) {
    try { updateTransform(transform); setError(''); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not apply this transform.'); }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!importedModel) return;
    if (values.some(value => !value.trim())) { setError('Enter a number for each axis.'); return; }
    apply({ ...importedModel.transform, [field]: values.map(Number) as [number, number, number] });
  }

  return <aside className="right-tool-rail" aria-label="Build plate tools">
    {activeTool && importedModel && <section className="model-transform-panel" aria-label={`${activeTool} controls`}>
      <header><strong>{activeTool}</strong><button type="button" aria-label="Close transform controls" onClick={() => setActiveTool(null)}><X size={15}/></button></header>
      {activeTool === 'Basic lay-flat' ? <>
        <p>Places a model axis downward and rests it on the plate. This does not select an individual mesh face.</p>
        <label>Downward model axis<select value={face} onChange={event => setFace(event.target.value)}>
          {['−Z (original bottom)', '+Z', '+X', '−X', '−Y', '+Y'].map((label, index) => <option key={label} value={index}>{label}</option>)}
        </select></label>
        <button type="button" disabled={!enabled} onClick={() => apply({ ...importedModel.transform, rotation: faceRotations[Number(face)], position: [importedModel.transform.position[0], importedModel.transform.position[1], 0] })}>Lay flat</button>
      </> : <form onSubmit={submit}>
        <p>Drag a colored handle on the model, or enter exact values below and apply.</p>
        <p>{activeTool === 'Move' ? 'X/Y offset from plate center; Z is height above the plate.' : activeTool === 'Scale' ? '100% keeps the original size on that model axis.' : 'Rotation around printer axes. The model rests on the plate at its current Z offset.'}</p>
        {activeTool === 'Scale' && <label className="validation-checkbox"><input type="checkbox" checked={uniformScale} onChange={event => setUniformScale(event.target.checked)}/>Keep proportions</label>}
        <div className="model-transform-panel__axes">{['X', 'Y', 'Z'].map((axis, index) => <label key={axis}>{axis} ({unit})
          <input aria-label={`${activeTool} ${axis} (${unit})`} type="number" step="any" required value={values[index]} disabled={!enabled}
            onChange={event => { const text = event.target.value; setValues(current => current.map((value, i) => i === index ? text : activeTool === 'Scale' && uniformScale && text && Number.isFinite(Number(text)) ? String(Number(text) / importedModel.transform.scale[index] * importedModel.transform.scale[i]) : value)); }}/>
        </label>)}</div>
        <button type="submit" disabled={!enabled}>Apply {activeTool.toLowerCase()}</button>
      </form>}
      {error && <p className="project-export__error" role="alert">{error}</p>}
      <footer>
        <button type="button" disabled={!enabled || !canUndo} onClick={undoTransform}>Undo transform</button>
        <button type="button" disabled={!enabled || !canRedo} onClick={redoTransform}>Redo transform</button>
        <button type="button" disabled={!enabled} onClick={() => apply({ ...importedModel.transform, position: [0, 0, 0] })}>Center on plate</button>
        <button type="button" disabled={!enabled} onClick={() => apply(defaultModelTransform())}>Reset transform</button>
      </footer>
      <small>Save Project keeps these edits in an editable .autoslicer file. Export 3MF carries the placement into Orca. Autosave provides local recovery when enabled.</small>
    </section>}
    <div className="tool-stack" role="toolbar" aria-label="Viewer tools">
      <span className={`tool-stack__indicator ${activeTool ? 'is-ready is-animating' : ''}`}
        style={{ transform: `translateY(${Math.max(0, rightTools.findIndex(tool => tool.label === activeTool)) * 58}px)` }} aria-hidden="true"/>
      {rightTools.map(tool => {
        const Icon = tool.icon;
        return <button className={activeTool === tool.label ? 'is-active' : ''} type="button" key={tool.label}
          title={enabled ? tool.label : 'Import a model to use this tool'} aria-label={tool.label} aria-pressed={activeTool === tool.label}
          disabled={!enabled} onClick={() => setActiveTool(current => current === tool.label ? null : tool.label)}>
          <Icon size={tool.label === 'Basic lay-flat' ? 33 : 25} strokeWidth={1.8}/><span className="sr-only">{tool.label}</span>
        </button>;
      })}
    </div>
  </aside>;
}
