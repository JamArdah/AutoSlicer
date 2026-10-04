import type { RegistryEntry, SettingRegistry } from './settingRegistry.ts';
import { evaluateRecommendations, type ManualOverride, type Recommendation } from './settingValidation.ts';
import { projectMappingKeys } from './filamentSettings.ts';
const reservedProjectKeys = new Set([...projectMappingKeys, 'extruder_printable_height', 'nozzle_diameter']);
export function decodeOrcaValue(entry: RegistryEntry, value: unknown): unknown {
  if (entry.orca_format === 'single-string-list') {
    if (!Array.isArray(value) || value.length !== 1) throw new Error(`Unsupported profile value shape for ${entry.orca_key}.`);
    value = value[0];
  }
  if (entry.value_type === 'number' || entry.value_type === 'percent') {
    if (typeof value === 'number') return value;
    if (typeof value !== 'string' || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)%?$/.test(value.trim())) throw new Error(`Invalid numeric profile value for ${entry.orca_key}.`);
    return Number(value.trim().replace(/%$/, ''));
  }
  if (entry.value_type === 'boolean' && typeof value === 'string') {
    if (value === '1' || value === 'true') return true;
    if (value === '0' || value === 'false') return false;
    throw new Error(`Invalid boolean profile value for ${entry.orca_key}.`);
  }
  return value;
}
export function registryBase(registry: SettingRegistry, settings: Record<string, unknown>) {
  const typed = structuredClone(settings);
  for (const entry of registry.entries) if ((registry.testOnly || entry.profile_scope === 'process') && Object.prototype.hasOwnProperty.call(settings, entry.orca_key)) typed[entry.orca_key] = decodeOrcaValue(entry, settings[entry.orca_key]);
  return typed;
}
export function encodeOrcaValue(entry: RegistryEntry, value: unknown): unknown {
  if (entry.orca_format === 'native') return structuredClone(value);
  const scalar = typeof value === 'boolean' ? (value ? '1' : '0') : String(value);
  if (entry.orca_format === 'string' || entry.orca_format === 'boolean-string') return scalar;
  if (entry.orca_format === 'percent-string') return `${scalar}%`;
  if (entry.orca_format === 'single-string-list') return [scalar];
  throw new Error(`Missing project formatter for ${entry.orca_key}.`);
}
export type ExportValidation = { registry: SettingRegistry; overrides: ManualOverride[]; recommendations: Recommendation[]; deep: boolean; triggers: string[]; orcaVersion: string };
export function validatedProjectSettings(base: Record<string, unknown>, printer: Record<string, unknown>, input: ExportValidation, protectedKeys = reservedProjectKeys) {
  const { registry } = input;
  if (registry.testOnly) throw new Error('Synthetic settings cannot be applied to a real Orca export.');
  if (!registry.supportedVersions.includes(input.orcaVersion)) throw new Error('The registry does not support this selected Orca version.');
  const typed = registryBase(registry, base);
  const review = evaluateRecommendations(registry, typed, input.overrides, input.recommendations, printer, { deep: input.deep, triggers: input.triggers });
  if (review.overrideErrors.length) throw new Error(review.overrideErrors.join(' '));
  const settings = structuredClone(base);
  for (const entry of registry.entries) {
    if (JSON.stringify(review.settings[entry.orca_key]) === JSON.stringify(typed[entry.orca_key])) continue;
    if (reservedProjectKeys.has(entry.orca_key) || protectedKeys.has(entry.orca_key) || entry.profile_scope !== 'process') throw new Error(`This printer, filament or project setting cannot be optimized: ${entry.orca_key}.`);
    settings[entry.orca_key] = encodeOrcaValue(entry, review.settings[entry.orca_key]);
  }
  return { settings, review };
}
