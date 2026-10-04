import { useFilaments } from './FilamentContext';
import { useOrca } from './OrcaContext';
import { useModelProject } from './ModelProjectContext';
import { resolveSlotProfile } from '../lib/filamentSettings';

export function FilamentSetup() {
  const f = useFilaments(), orca = useOrca(), {importedModel:model} = useModelProject();
  if (!model) return <section className="settings-card"><h4>Project colors and nozzles</h4><p>Import a model to assign filament profiles, colors and nozzles. Your printer preset stays unchanged.</p></section>;
  const parts = model.colors?.parts ?? [{key:'part-1',name:model.fileName,filament:1,painted:false}];
  const required = [...(model.colors?.usedPaintSlots ?? []),...(model.colors?.layerSlots ?? []),...parts.map(p => f.partFilaments[p.key] ?? p.filament)];
  return <section className="settings-card filament-setup"><h4>Project colors and nozzles</h4>
    <p>Each numbered color uses an Orca filament profile and a physical nozzle. Imported painting and color-by-height assignments keep their slot numbers.</p>
    <div className="filament-slot-list">{f.slots.map((slot,i) => <fieldset className="filament-slot" key={i}><legend>Filament {i+1}</legend>
      <label>Color<input type="color" aria-label={`Filament ${i+1} color`} value={slot.color} onChange={e => f.changeSlot(i,{color:e.target.value})}/></label>
      <label>Profile<select aria-label={`Filament ${i+1} profile`} value={resolveSlotProfile(slot,f.profilesForTool(slot.tool))?.id ?? ''} onChange={e => {const p = f.profilesForTool(slot.tool).find(p => p.id === e.target.value); f.changeSlot(i,{profileId:p?.id ?? '',profileName:p?.name ?? ''});}}><option value="">{slot.profileName ? `Choose local profile (${slot.profileName})` : 'Choose a filament profile'}</option>{f.profilesForTool(slot.tool).map(p => <option key={p.id} value={p.id}>{p.name} · {p.source === 'user' ? `User / ${p.account}` : p.vendor}</option>)}</select></label>
      <label>Nozzle<select aria-label={`Filament ${i+1} nozzle`} value={slot.tool} onChange={e => f.changeSlot(i,{tool:Number(e.target.value)})}>{slot.tool > (orca.printer?.nozzleDiameters.length ?? 0) && <option value={slot.tool}>Nozzle {slot.tool} unavailable</option>}{orca.printer?.nozzleDiameters.map((d,j) => <option key={j} value={j+1}>Nozzle {j+1} · {d} mm</option>)}</select></label>
    </fieldset>)}</div>
    <div className="local-actions"><button disabled={!orca.printer || f.slots.length >= 64} onClick={f.addSlot}>Add color</button><button disabled={f.slots.length <= 1 || required.includes(f.slots.length)} onClick={f.removeLast}>Remove unused last color</button><button disabled={!orca.catalog?.currentFilaments?.length || (model.colors?.slots.length ?? 0) > (orca.catalog?.currentFilaments?.length ?? 0)} onClick={f.useCurrentPalette}>Use current Orca filaments</button></div>
    <details open={parts.length < 8}><summary>Part assignments ({parts.length})</summary>{parts.map(p => <label key={p.key}>{p.name}{p.painted ? ' · painting retained' : ''}<select aria-label={`${p.key} filament`} value={f.partFilaments[p.key] ?? p.filament} onChange={e => f.assignPart(p.key,Number(e.target.value))}>{f.slots.map((s,i) => <option key={i} value={i+1}>Filament {i+1} · {s.profileName || 'choose profile'} · {s.color}</option>)}</select></label>)}</details>
    <p>{orca.printer?.nozzleDiameters.length === 1 ? 'Multiple colors share nozzle 1. Automatic switching depends on your Orca printer preset; configure manual changes in Orca when needed.' : 'Each nozzle keeps the settings from your selected Orca printer preset.'} Orca calculates flushing defaults; review purge and wipe-tower settings before slicing.</p>
    {model.colors?.usedPaintSlots.length ? <p>The viewer shows part base colors. Painted sub-triangles are preserved in the exported file for Orca.</p> : null}
    {!!f.issues.length && <ul className="orca-warning" role="status">{f.issues.map((issue,i) => <li key={i}>{issue}</li>)}</ul>}
    {f.ready && <p className="orca-status">{f.slots.length} filament {f.slots.length === 1 ? 'slot' : 'slots'} ready · {orca.printer?.nozzleDiameters.length} physical {orca.printer?.nozzleDiameters.length === 1 ? 'nozzle' : 'nozzles'}</p>}
  </section>;
}
