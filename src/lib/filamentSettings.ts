import type { ResolvedProfile, OrcaProfile } from './orca.ts';
import { validColor, type FilamentSlot } from './modelColors.ts';

const metadata = new Set(['name','type','from','inherits','instantiation','setting_id','filament_id','compatible_printers','compatible_printers_condition','compatible_prints','compatible_prints_condition']);
export const projectMappingKeys = new Set(['name','printer_settings_id','print_settings_id','filament_settings_id','filament_ids','curr_bed_type','filament_colour','filament_map','filament_map_mode','physical_extruder_map','filament_nozzle_map','filament_volume_map','flush_volumes_matrix','flush_volumes_vector','flush_multiplier']);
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
  return new Set([...projectMappingKeys, ...Object.keys(printer), ...materials.flatMap(m => Object.keys(m))].filter(key => projectMappingKeys.has(key) || !Object.prototype.hasOwnProperty.call(process, key)));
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
