import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { Mesh, MeshStandardMaterial } from 'three';
import { useModelProject } from './ModelProjectContext';
import { useOrca } from './OrcaContext';
import { profilesForPrinter } from '../lib/orca';
import { resolveSlotProfile, materialSlotsIssue, nozzleAssignmentIssue, type ExportFilament } from '../lib/filamentSettings';
import { colorAssignmentIssue, validColor, type FilamentSlot } from '../lib/modelColors';
import { modelColorExportIssue, projectSettings, type ExportSetup } from '../lib/projectExport';

function useFilamentState() {
  const orca = useOrca();
  const { importedModel: model, inputs, setInputs } = useModelProject();
  const slots = inputs.filamentSlots ?? [], partFilaments = inputs.partFilaments ?? {};
  const profilesForTool = (tool: number) => profilesForPrinter(orca.catalog, 'filament', orca.printer, tool).filter(p => !p.issue);
  function matchingSlot(name: string, color: string, tool: number): FilamentSlot {
    const candidates = profilesForTool(tool).filter(p => p.name === name), users = candidates.filter(p => p.source === 'user');
    const choices = users.length ? users : candidates, p = choices.length === 1 ? choices[0] : undefined;
    return { profileId:p?.id ?? '', profileName:name, color, tool };
  }
  useEffect(() => {
    if (!model || inputs.filamentSlots || !orca.catalog || !orca.printer || !orca.filament) return;
    const source = model.colors?.slots;
    const next = source?.length ? source.map(s => matchingSlot(s.name,s.color,s.tool)) : [{ profileId:orca.filament.id, profileName:orca.filament.name, color:orca.catalog.currentColors?.[0] ?? '#15D4CA', tool:1 }];
    setInputs(current => current.filamentSlots ? current : { ...current,filamentSlots:next,partFilaments:{} });
    if (next[0]?.profileId && next[0].profileId !== orca.selection.filament) orca.choose('filament',next[0].profileId);
  }, [model?.id,inputs.filamentSlots,orca.catalog,orca.printer?.id,orca.filament?.id]);
  const matched = slots.map(s => resolveSlotProfile(s,profilesForTool(s.tool)));
  const ids = matched.filter(p => !!p).map(p => p!.id);
  useEffect(() => { orca.setExtraProfileIds([...new Set(ids)]); }, [JSON.stringify(ids)]);
  const filaments: ExportFilament[] = slots.flatMap((s,i) => matched[i] ? [{profile:matched[i]!,color:s.color,tool:s.tool}] : []);
  const setup: ExportSetup | null = orca.printer && orca.filament && orca.process && orca.buildVolume ? { printer:orca.printer,filament:orca.filament,process:orca.process,volume:orca.buildVolume,bed:orca.selection.bed,resolved:orca.resolved,filaments,partFilaments } : null;
  const issues: string[] = [];
  if (model) {
    const assignment = colorAssignmentIssue(model.colors,slots,partFilaments); if (assignment) issues.push(assignment);
    slots.forEach((s,i) => { if (!matched[i]) issues.push(`Filament ${i+1}: choose a local profile compatible with nozzle ${s.tool}. “${s.profileName || 'unassigned'}” is unavailable.`); else if (!orca.resolved.some(p => p.id === matched[i]!.id)) issues.push(`Filament ${i+1}: waiting for its profile to load.`); });
    if (orca.printer) { const issue = materialSlotsIssue(orca.printer,orca.selection.bed,filaments); if (issue) issues.push(issue); }
    if (orca.process && slots.some(s => !profilesForPrinter(orca.catalog,'process',orca.printer,s.tool).some(p => p.id === orca.process!.id))) issues.push('Choose a process compatible with every selected nozzle.');
    const heightIssue = modelColorExportIssue(model); if (heightIssue) issues.push(heightIssue);
    if (setup && orca.ready && !issues.length) { try { const settings = projectSettings(setup).settings; const issue = nozzleAssignmentIssue(model,filaments,settings,partFilaments); if (issue) issues.push(issue); } catch (e) { issues.push(e instanceof Error ? e.message : String(e)); } }
  }
  function changeSlot(index: number, changes: Partial<FilamentSlot>) {
    setInputs(current => ({ ...current,filamentSlots:slots.map((s,i) => i === index ? {...s,...changes} : s) }));
    if (index === 0 && changes.profileId) orca.choose('filament',changes.profileId);
  }
  function useCurrentPalette() {
    if (!orca.catalog || !model) return;
    const names = orca.catalog.currentFilaments ?? [orca.catalog.current?.filament ?? ''], source = model.colors?.slots;
    if (source?.length && names.length < source.length) return;
    const next = names.map((name,i) => matchingSlot(name,source?.[i]?.color ?? orca.catalog!.currentColors?.[i] ?? '#15D4CA',source?.[i]?.tool ?? Math.min(i+1,orca.printer?.nozzleDiameters.length ?? 1)));
    setInputs(current => ({ ...current,filamentSlots:next }));
    if (next[0]?.profileId) orca.choose('filament',next[0].profileId);
  }
  useEffect(() => {
    model?.object.traverse(child => { if (!(child instanceof Mesh)) return; const key = child.userData.partKey || 'part-1', part = model?.colors?.parts.find(p => p.key === key), n = partFilaments[key] ?? part?.filament ?? 1, color = slots[n-1]?.color; if (validColor(color) && child.material instanceof MeshStandardMaterial) child.material.color.set(color); });
  }, [model?.id,JSON.stringify(slots),JSON.stringify(partFilaments)]);
  return { slots,partFilaments,filaments,setup,issues,ready:orca.ready && !!model && !!slots.length && !issues.length,profilesForTool,changeSlot,useCurrentPalette,
    addSlot: () => { if (slots.length >= 64 || !model) return; const p = orca.filament; setInputs(current => ({ ...current,filamentSlots:[...slots,{profileId:p?.id ?? '',profileName:p?.name ?? '',color:'#15D4CA',tool:Math.min(slots.length+1,orca.printer?.nozzleDiameters.length ?? 1)}] })); },
    removeLast: () => { if (slots.length > 1) setInputs(current => ({ ...current,filamentSlots:slots.slice(0,-1) })); },
    assignPart: (key: string,slot: number) => setInputs(current => ({ ...current,partFilaments:{...current.partFilaments,[key]:slot} })) };
}
const FilamentContext = createContext<ReturnType<typeof useFilamentState> | null>(null);
export function FilamentProvider({children}:{children:ReactNode}) { const value = useFilamentState(); return <FilamentContext.Provider value={value}>{children}</FilamentContext.Provider>; }
export function useFilaments() { const value = useContext(FilamentContext); if (!value) throw new Error('FilamentProvider is required.'); return value; }
