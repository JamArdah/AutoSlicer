import type { ResolvedProfile, OrcaProfile } from './orca.ts';
import { validColor, type FilamentSlot } from './modelColors.ts';
import type { ImportedModel } from './modelImport.ts';

const metadata = new Set(['name','type','from','inherits','instantiation','setting_id','filament_id','description','version','compatible_printers','compatible_printers_condition','compatible_prints','compatible_prints_condition']);
export const projectMappingKeys = new Set(['name','printer_settings_id','print_settings_id','filament_settings_id','filament_ids','curr_bed_type','filament_colour','filament_map','filament_map_mode','physical_extruder_map','filament_nozzle_map','filament_volume_map','flush_volumes_matrix','flush_volumes_vector','flush_multiplier','extruder_type','nozzle_volume_type','nozzle_flush_dataset']);
export type ExportFilament = { profile: OrcaProfile; color: string; tool: number };
export function combineProfiles(printer: Record<string, unknown>, process: Record<string, unknown>, materials: Record<string, unknown>[]) {
  const settings: Record<string, unknown> = {};
  for (const profile of [printer, process]) for (const [key, value] of Object.entries(profile)) if (!metadata.has(key)) settings[key] = structuredClone(value);
  const keys = new Set(materials.flatMap(m => Object.keys(m)));
  for (const key of keys) {
    if (metadata.has(key) || projectMappingKeys.has(key)) continue;
    const values = materials.map(m => m[key]);
    if (values.some(v => v === undefined)) throw new Error(`Filament profiles have incompatible fields (${key}). Choose profiles with matching setting structures.`);
    if (values.every(v => Array.isArray(v) && v.length === 1)) settings[key] = values.map(v => structuredClone((v as unknown[])[0]));
    else if (values.every(v => JSON.stringify(v) === JSON.stringify(values[0]))) settings[key] = structuredClone(values[0]);
    else throw new Error(`Cannot safely combine the filament setting ${key}. Its values are not per-filament lists. Choose compatible profiles.`);
  }
  return settings;
}
export function materialSlotsIssue(printer: OrcaProfile, bed: string, slots: ExportFilament[]) {
  if (!slots.length || slots.length > 64) return 'Choose between 1 and 64 filament slots.';
  for (const [i, s] of slots.entries()) {
    if (!Number.isInteger(s.tool) || s.tool < 1 || s.tool > printer.nozzleDiameters.length) return `Filament ${i + 1}: choose an available nozzle.`;
    if (!validColor(s.color)) return `Filament ${i + 1}: choose a valid preview color.`;
    if (s.profile.issue || !s.profile.bedKeys.includes(bed)) return `Filament ${i + 1}: the profile does not support the selected bed surface.`;
  }
  return '';
}
// Validation uses every physical nozzle: preserve the actual printer arrays and
// apply the strictest bound. This also covers support/tool choices made in Orca.
export function protectedProfileKeys(printer: Record<string, unknown>, process: Record<string, unknown>, materials: Record<string, unknown>[]) {
  return new Set([...projectMappingKeys, ...Object.keys(printer), ...materials.flatMap(m => Object.keys(m))]);
}
export function resolveSlotProfile(slot: FilamentSlot, profiles: OrcaProfile[]) {
  const exact = profiles.find(p => p.id === slot.profileId && p.name === slot.profileName);
  const named = profiles.filter(p => p.name === slot.profileName);
  return exact ?? (named.length === 1 ? named[0] : undefined);
}
export function loadedSettings(profile: OrcaProfile, resolved: ResolvedProfile[]) {
  const settings = resolved.find(p => p.id === profile.id)?.settings;
  if (!settings) throw new Error(`The selected profile ${profile.name} is not loaded. Reconnect Orca setup.`);
  return settings;
}

export function processNozzleIssue(printer: Record<string, unknown>, process: Record<string, unknown>, tools: number[]) {
  const nozzles = printer.nozzle_diameter as unknown[];
  for (const key of ['layer_height','initial_layer_print_height']) {
    if (process[key] === undefined) continue;
    for (const tool of new Set(tools)) {
      const raw = process[key], text = String(raw), diameter = Number(nozzles[tool-1]);
      const value = text.endsWith('%') ? Number(text.slice(0,-1))*diameter/100 : Number(raw);
      if (!Number.isFinite(value) || value <= 0) return `The process has an invalid ${key} value.`;
      for (const [limitKey, minimum] of [['min_layer_height',true],['max_layer_height',false]] as const) {
        const limit = printer[limitKey]; if (limit === undefined) continue;
        if (!Array.isArray(limit) || limit.length !== nozzles.length || !Number.isFinite(Number(limit[tool-1]))) return `The printer ${limitKey} array is incomplete. Correct the preset in Orca.`;
        const bound = Number(limit[tool-1]);
        if (bound > 0 && (minimum ? value < bound-1e-9 : value > bound+1e-9)) return `${key} (${value} mm) is outside nozzle ${tool}'s ${limitKey} (${bound} mm). Choose a compatible process profile.`;
      }
    }
  }
  return '';
}

export function nozzleAssignmentIssue(model: ImportedModel, filaments: ExportFilament[], printer: Record<string, unknown>, parts: Record<string, number> = {}) {
  const used = new Set([...(model.colors?.usedPaintSlots ?? []), ...(model.colors?.layerSlots ?? []), ...(model.colors?.parts.map(p => parts[p.key] ?? p.filament) ?? [parts['part-1'] ?? 1])]);
  if ((printer.nozzle_diameter as unknown[] | undefined)?.length && (printer.nozzle_diameter as unknown[]).length > 1 && String(printer.single_extruder_multi_material) !== '1') {
    const tools = [...used].map(s => filaments[s-1]?.tool);
    if (tools.some(t => t === undefined)) return 'An imported assignment references a missing filament slot.';
    if (new Set(tools).size !== tools.length) return 'Two used colors are assigned to the same nozzle, but the printer preset has no filament switching. Assign each used color to a separate nozzle or configure switching in Orca.';
  }
  return '';
}
