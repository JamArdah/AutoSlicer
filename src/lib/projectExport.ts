import { Mesh, Vector3 } from 'three';
import { zip, strToU8 } from 'three/examples/jsm/libs/fflate.module.js';
import type { ImportedModel } from './modelImport.ts';
import { sceneUnitsPerMm, plateSurfaceSceneY } from './modelImport.ts';
import type { BuildVolume, OrcaProfile, ResolvedProfile } from './orca.ts';
import { validatedProjectSettings, type ExportValidation } from './registryExport.ts';

export type ExportSetup = {
  printer: OrcaProfile; filament: OrcaProfile; process: OrcaProfile;
  volume: BuildVolume; bed: string; resolved: ResolvedProfile[];
  validation?: ExportValidation;
};
const bedTypes: Record<string, string> = {
  cool_plate_temp: 'Cool Plate', eng_plate_temp: 'Engineering Plate', hot_plate_temp: 'High Temp Plate',
  textured_plate_temp: 'Textured PEI Plate', supertack_plate_temp: 'SuperTack Plate'
};
const profileMetadata = new Set(['name', 'type', 'from', 'inherits', 'instantiation', 'setting_id', 'filament_id',
  'compatible_printers', 'compatible_printers_condition', 'compatible_prints', 'compatible_prints_condition']);
const xml = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[character]!));
const number = (value: number) => {
  if (!Number.isFinite(value)) throw new Error('The model contains invalid coordinates.');
  return String(Math.abs(value) < 0.0000005 ? 0 : Math.round(value * 1e6) / 1e6);
};

export function projectSettings(setup: ExportSetup) {
  if (!bedTypes[setup.bed] || !setup.filament.bedKeys.includes(setup.bed)) throw new Error('Choose a valid bed surface in Orca setup.');
  const selected = [setup.printer, setup.process, setup.filament].map(profile => {
    const resolved = setup.resolved.find(item => item.id === profile.id);
    if (!resolved) throw new Error('The selected profiles are not loaded. Reconnect Orca setup.');
    return resolved.settings;
  });
  if (!Array.isArray(selected[0].nozzle_diameter) || selected[0].nozzle_diameter.length !== 1) {
    throw new Error('This exporter currently supports printers with one nozzle only.');
  }
  const settings: Record<string, unknown> = {};
  for (const profile of selected) {
    for (const [key, value] of Object.entries(profile)) if (!profileMetadata.has(key)) settings[key] = value;
  }
  // Export identities describe the selected presets, not their inheritance parents.
  Object.assign(settings, {
    name: 'project_settings', printer_settings_id: setup.printer.name,
    print_settings_id: setup.process.name, filament_settings_id: [setup.filament.name],
    filament_ids: [selected[2].filament_id ?? ''], curr_bed_type: bedTypes[setup.bed]
  });
  // Installed BBL profiles can contain [] here, but an Orca project uses one
  // default value per nozzle. Match Orca's own unsliced re-export/default;
  // retain the exact original profile in the sidecar rather than editing it.
  const compatibilityAdjustments: string[] = [];
  // Orca's GUI dereferences this project option during import. Installed
  // filament presets often omit it because color is normally chosen in the UI.
  if (settings.filament_colour === undefined || (Array.isArray(settings.filament_colour) && settings.filament_colour.length === 0)) {
    const defaults = settings.default_filament_colour;
    const color = Array.isArray(defaults) && typeof defaults[0] === 'string' && /^#[0-9a-f]{6}$/i.test(defaults[0]) ? defaults[0] : '#15D4CA';
    settings.filament_colour = [color];
    compatibilityAdjustments.push('Missing or empty filament_colour supplied for the single-filament project preview.');
  }
  if (!Array.isArray(settings.filament_colour) || settings.filament_colour.length !== 1 || typeof settings.filament_colour[0] !== 'string' || !/^#[0-9a-f]{6}$/i.test(settings.filament_colour[0])) {
    throw new Error('Export requires one valid filament preview color (#RRGGBB). Reconnect the selected base profiles.');
  }
  if (Array.isArray(settings.extruder_printable_height) && settings.extruder_printable_height.length === 0) {
    settings.extruder_printable_height = ['0'];
    compatibilityAdjustments.push('Empty extruder_printable_height serialized as the single-nozzle Orca default ["0"].');
  }
  if (setup.validation) {
    const checked = validatedProjectSettings(settings, selected[0], setup.validation);
    return { settings: checked.settings, originals: selected, compatibilityAdjustments, validationReport: checked.review };
  }
  return { settings, originals: selected, compatibilityAdjustments, validationReport: null };
}

export function projectEntries(model: ImportedModel, setup: ExportSetup) {
  const { settings, originals, compatibilityAdjustments, validationReport } = projectSettings(setup);
  const vertices: string[] = [], triangles: string[] = [];
  const point = new Vector3();
  const lower = [Infinity, Infinity, Infinity], upper = [-Infinity, -Infinity, -Infinity];
  model.object.updateWorldMatrix(true, true);
  model.object.traverse(child => {
    if (!(child instanceof Mesh)) return;
    const positions = child.geometry.getAttribute('position');
    const indices = child.geometry.index;
    if (!positions || positions.itemSize !== 3 || (indices?.count ?? positions.count) % 3 !== 0) throw new Error('The model has invalid triangle geometry.');
    if (positions.count > 1500000) throw new Error('Export supports up to 1.5 million vertices per mesh.');
    // STL repeats the same corners for adjacent facets. 3MF needs shared vertex indices.
    const unique = new Map<string, number>();
    const indexMap: number[] = [];
    for (let index = 0; index < positions.count; index++) {
      point.fromBufferAttribute(positions, index).applyMatrix4(child.matrixWorld);
      const coordinates = [point.x / sceneUnitsPerMm + setup.volume.minX + setup.volume.width / 2,
        -point.z / sceneUnitsPerMm + setup.volume.minY + setup.volume.depth / 2,
        (point.y - plateSurfaceSceneY) / sceneUnitsPerMm];
      coordinates.forEach((value, axis) => { lower[axis] = Math.min(lower[axis], value); upper[axis] = Math.max(upper[axis], value); });
      const formatted = coordinates.map(number);
      const key = formatted.join(' ');
      let mapped = unique.get(key);
      if (mapped === undefined) {
        mapped = vertices.length; unique.set(key, mapped);
        vertices.push(`<vertex x="${formatted[0]}" y="${formatted[1]}" z="${formatted[2]}"/>`);
        if (vertices.length > 1500000) throw new Error('Export supports up to 1.5 million unique vertices.');
      }
      indexMap.push(mapped);
    }
    const reversed = child.matrixWorld.determinant() < 0;
    for (let index = 0; index < (indices?.count ?? positions.count); index += 3) {
      const corners = [0, 1, 2].map(offset => indices ? indices.getX(index + offset) : index + offset);
      if (corners.some(value => !Number.isInteger(value) || value < 0 || value >= positions.count)) throw new Error('The model has invalid triangle indices.');
      if (reversed) [corners[1], corners[2]] = [corners[2], corners[1]];
      triangles.push(`<triangle v1="${indexMap[corners[0]]}" v2="${indexMap[corners[1]]}" v3="${indexMap[corners[2]]}"/>`);
      if (triangles.length > 500000) throw new Error('Export supports up to 500,000 triangles.');
    }
  });
  if (!triangles.length) throw new Error('Import a model with printable mesh geometry first.');
  const { minX, minY, width, depth, height } = setup.volume;
  const minimum = [minX, minY, 0], maximum = [minX + width, minY + depth, height];
  if (lower.some((value, axis) => value < minimum[axis] - 0.001 || upper[axis] > maximum[axis] + 0.001)) {
    throw new Error('The model extends outside the selected printer’s build bounds. Move or scale it to fit, or choose a suitable printer.');
  }
  const name = xml(model.fileName.replace(/\.[^.]+$/, ''));
  const identity = '1 0 0 0 1 0 0 0 1 0 0 0';
  return {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="application/octet-stream"/><Default Extension="json" ContentType="application/json"/></Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="model" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`,
    '3D/3dmodel.model': `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Application">AutoSlicer</metadata><metadata name="BambuStudio:3mfVersion">1</metadata><metadata name="Title">${name}</metadata><resources><object id="1" type="model"><mesh><vertices>${vertices.join('')}</vertices><triangles>${triangles.join('')}</triangles></mesh></object><object id="2" type="model"><components><component objectid="1"/></components></object></resources><build><item objectid="2" transform="${identity}" printable="1"/></build></model>`,
    'Metadata/model_settings.config': `<?xml version="1.0" encoding="UTF-8"?><config><object id="2"><metadata key="name" value="${name}"/><metadata key="extruder" value="1"/><part id="1" subtype="normal_part"><metadata key="name" value="${name}"/><metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/></part></object><plate><metadata key="plater_id" value="1"/><metadata key="plater_name" value="AutoSlicer"/><metadata key="locked" value="false"/><model_instance><metadata key="object_id" value="2"/><metadata key="instance_id" value="0"/></model_instance></plate></config>`,
    'Metadata/project_settings.config': JSON.stringify(settings, null, 2),
    // Preserve even colliding unknown profile fields without exposing local profile paths/accounts.
    'Metadata/autoslicer_base_profiles.json': JSON.stringify({ mode: validationReport ? 'Offline mock recommendations and exact overrides, revalidated at export' : 'Unchanged base profiles; no optimization or manual overrides applied',
      validationReport, compatibilityAdjustments, printer: originals[0], process: originals[1], filament: originals[2] }, null, 2)
  };
}

export async function generateProject(model: ImportedModel, setup: ExportSetup): Promise<Uint8Array> {
  const files = Object.fromEntries(Object.entries(projectEntries(model, setup)).map(([path, content]) => [path, strToU8(content)]));
  return new Promise((resolve, reject) => zip(files, { level: 6 }, (error, data) => {
    if (error) reject(new Error('Could not package the 3MF project.'));
    else if (data.length > 64 * 1024 * 1024) reject(new Error('The exported project exceeds the current 64 MB limit.'));
    else resolve(data);
  }));
}
