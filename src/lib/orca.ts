import { invoke, isTauri } from '@tauri-apps/api/core';

export type ProfileScope = 'machine' | 'filament' | 'process';
export type BuildVolume = { width: number; depth: number; height: number; minX: number; minY: number; polygon: number[][] };
export type OrcaProfile = {
  id: string; name: string; scope: ProfileScope; source: string; vendor: string; account: string;
  compatiblePrinters: string[]; compatibilityCondition: string;
  nozzleDiameters: string[]; material: string[]; bedKeys: string[];
  buildVolume: BuildVolume | null; chain: string[]; issue: string | null;
};
export type OrcaCatalog = { appPath: string; configPath: string; scannedAt: string; profiles: OrcaProfile[]; warnings: string[] };
export type OrcaSelection = { machine: string; filament: string; process: string; bed: string };
export type ResolvedProfile = { id: string; settings: Record<string, unknown>; chain: string[] };
export const emptyOrcaSelection: OrcaSelection = { machine: '', filament: '', process: '', bed: '' };

// These map existing Orca bed temperature fields, not optimization registry tiers.
export const bedLabels: Record<string, string> = {
  cool_plate_temp: 'Cool Plate', eng_plate_temp: 'Engineering Plate', hot_plate_temp: 'Smooth PEI / High Temp Plate',
  textured_plate_temp: 'Textured PEI Plate', supertack_plate_temp: 'SuperTack Plate'
};

export function profilesForPrinter(catalog: OrcaCatalog | null, scope: ProfileScope, printer?: OrcaProfile) {
  if (scope !== 'machine' && !printer) return [];
  const names = printer ? [printer.name, ...printer.chain] : [];
  return catalog?.profiles.filter(profile => profile.scope === scope && (scope === 'machine'
    || profile.compatiblePrinters.length === 0 || profile.compatiblePrinters.some(name => names.includes(name)))) ?? [];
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
