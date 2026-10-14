import { invoke, isTauri } from '@tauri-apps/api/core';
import { compatibilityResult } from './profileCompatibility.ts';
import { platePolygons } from './plateGeometry.ts';

export type ProfileScope = 'machine' | 'filament' | 'process';
export type BuildVolume = { width: number; depth: number; height: number; minX: number; minY: number; polygon: number[][]; exclusions?: number[][][]; exclusionError?: string };
export type OrcaProfile = {
  id: string; name: string; scope: ProfileScope; source: string; vendor: string; account: string;
  compatiblePrinters: string[]; compatibilityCondition: string;
  nozzleDiameters: string[]; material: string[]; bedKeys: string[];
  buildVolume: BuildVolume | null; chain: string[]; issue: string | null;
  printerModel?: string; compatibilitySettings?: Record<string, unknown>;
};
export type OrcaCatalog = { appPath: string; appVersion?: string; configPath: string; scannedAt: string; profiles: OrcaProfile[]; warnings: string[]; current?: Record<string, string>; currentFilaments?: string[]; currentColors?: string[] };
export type OrcaSelection = { machine: string; filament: string; process: string; bed: string };
export type ResolvedProfile = { id: string; settings: Record<string, unknown>; chain: string[]; defaultsApplied?: string[]; originalSettings?: Record<string, unknown>; projectDefaults?: Record<string, unknown> };
export const emptyOrcaSelection: OrcaSelection = { machine: '', filament: '', process: '', bed: '' };

// These map existing Orca bed temperature fields, not optimization registry tiers.
export const bedLabels: Record<string, string> = {
  cool_plate_temp: 'Cool Plate', eng_plate_temp: 'Engineering Plate', hot_plate_temp: 'Smooth PEI / High Temp Plate',
  textured_plate_temp: 'Textured PEI Plate', supertack_plate_temp: 'SuperTack Plate'
};

export function profilesForPrinter(catalog: OrcaCatalog | null, scope: ProfileScope, printer?: OrcaProfile, tool = 0) {
  if (scope !== 'machine' && !printer) return [];
  const names = printer ? [printer.name, ...printer.chain] : [];
  return catalog?.profiles.filter(profile => profile.scope === scope && (scope === 'machine'
    || ((profile.compatiblePrinters.length === 0 || profile.compatiblePrinters.some(name => names.includes(name)))
      && (tool ? [tool] : printer?.nozzleDiameters?.map((_, i) => i + 1) ?? [1]).some(t => compatibilityResult(profile.compatibilityCondition ?? '', printer?.nozzleDiameters ? { ...printer.compatibilitySettings, nozzle_diameter: [printer.nozzleDiameters[t - 1]] } : printer?.compatibilitySettings ?? {}) === true)))) ?? [];
}

export function printerExportIssue(printer?: OrcaProfile) {
  if (!printer) return 'Choose a printer in Orca setup.';
  if (!printer.nozzleDiameters.length || printer.nozzleDiameters.length > 64 || printer.nozzleDiameters.some(n => !Number.isFinite(Number(n)) || Number(n) <= 0)) return 'The selected printer has an invalid or unsupported nozzle configuration.';
  if (printer.buildVolume) { try { platePolygons(printer.buildVolume); } catch (error) { return error instanceof Error ? error.message : 'The printer plate outline is invalid.'; } }
  return '';
}

export function currentOrcaSelection(catalog: OrcaCatalog): OrcaSelection {
  const result = { ...emptyOrcaSelection };
  for (const scope of ['machine', 'filament', 'process'] as const) {
    const printer = catalog.profiles.find(p => p.id === result.machine);
    const matches = profilesForPrinter(catalog, scope, printer).filter(p => !p.issue && p.name === catalog.current?.[scope]);
    const users = matches.filter(p => p.source === 'user');
    const choices = users.length ? users : matches;
    if (choices.length === 1) result[scope] = choices[0].id;
  }
  const beds: Record<string, string> = { '1': 'cool_plate_temp', '2': 'eng_plate_temp', '3': 'hot_plate_temp', '4': 'textured_plate_temp', '5': 'supertack_plate_temp' };
  const bed = beds[catalog.current?.curr_bed_type ?? ''];
  if (catalog.profiles.find(p => p.id === result.filament)?.bedKeys.includes(bed)) result.bed = bed;
  return result;
}

// A project cannot supply executable/config paths. Match only the local, scanned catalog.
export function restoreProjectSelection(catalog: OrcaCatalog, saved: { selection: OrcaSelection; names: { machine: string; filament: string; process: string } }) {
  const selection = { ...emptyOrcaSelection };
  const warnings: string[] = [];
  for (const scope of ['machine', 'filament', 'process'] as const) {
    const printer = catalog.profiles.find(profile => profile.id === selection.machine);
    const available = profilesForPrinter(catalog, scope, printer).filter(profile => !profile.issue);
    const exact = available.find(profile => profile.id === saved.selection[scope] && profile.name === saved.names[scope]);
    const matches = available.filter(profile => profile.name === saved.names[scope]);
    const match = exact ?? (matches.length === 1 ? matches[0] : undefined);
    selection[scope] = match?.id ?? '';
    if (!match && saved.selection[scope]) warnings.push(`Saved ${scope} profile is unavailable or ambiguous. Choose it in Orca setup.`);
  }
  const filament = catalog.profiles.find(profile => profile.id === selection.filament);
  if (filament?.bedKeys.includes(saved.selection.bed) && bedLabels[saved.selection.bed]) selection.bed = saved.selection.bed;
  else if (saved.selection.bed) warnings.push('Saved bed surface is unavailable. Choose it in Orca setup.');
  return { selection, warnings };
}

export async function readOrca<T>(request: Record<string, unknown>): Promise<T> {
  let result: T & { error?: string };
  if (isTauri()) {
    result = JSON.parse(await invoke<string>('orca_read', { request: JSON.stringify(request) }));
  } else if ((import.meta as ImportMeta & { env: { DEV: boolean } }).env.DEV) {
    const response = await fetch('/__autoslicer/orca', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request)
    });
    if (!response.headers.get('content-type')?.includes('application/json')) {
      throw new Error('Local Orca scanning is available in the Windows desktop app or the local development server.');
    }
    result = await response.json();
  } else {
    throw new Error('Open the Windows desktop app to read your local Orca profiles.');
  }
  if (result.error) throw new Error(result.error);
  return result;
}
