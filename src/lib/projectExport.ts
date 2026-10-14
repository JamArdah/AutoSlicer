import { Mesh, Vector3 } from 'three';
import { zip, strToU8 } from 'three/examples/jsm/libs/fflate.module.js';
import type { ImportedModel } from './modelImport.ts';
import { sceneUnitsPerMm, plateSurfaceSceneY } from './modelImport.ts';
import { placementIssue } from './modelLimits.ts';
import type { BuildVolume, OrcaProfile, ResolvedProfile } from './orca.ts';
import { validatedProjectSettings, type ExportValidation } from './registryExport.ts';
import { combineProfiles, loadedSettings, materialSlotsIssue, processNozzleIssue, protectedProfileKeys, nozzleAssignmentIssue, type ExportFilament } from './filamentSettings.ts';
import { colorAssignmentIssue, validColor } from './modelColors.ts';

export type ExportSetup = {
  printer: OrcaProfile; filament: OrcaProfile; process: OrcaProfile;
  volume: BuildVolume; bed: string; resolved: ResolvedProfile[];
  filaments?: ExportFilament[]; partFilaments?: Record<string, number>;
  validation?: ExportValidation;
};
const bedTypes: Record<string, string> = {
  cool_plate_temp: 'Cool Plate', eng_plate_temp: 'Engineering Plate', hot_plate_temp: 'High Temp Plate',
  textured_plate_temp: 'Textured PEI Plate', supertack_plate_temp: 'SuperTack Plate'
};
const xml = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[character]!));
const number = (value: number) => {
  if (!Number.isFinite(value)) throw new Error('The model contains invalid coordinates.');
  return String(Math.abs(value) < 0.0000005 ? 0 : Math.round(value * 1e6) / 1e6);
};

function defaultColor(settings: Record<string, unknown>) {
  const colors = settings.filament_colour;
  if (colors !== undefined && (!Array.isArray(colors) || colors.length > 1 || colors.some(c => !validColor(c)))) throw new Error('Invalid filament preview color. Choose an explicit project color.');
  if (Array.isArray(colors) && colors.length) return colors[0] as string;
  const defaults = settings.default_filament_colour;
  return Array.isArray(defaults) && validColor(defaults[0]) ? defaults[0] : '#15D4CA';
}
export function projectSettings(setup: ExportSetup) {
  if (!bedTypes[setup.bed] || !setup.filament.bedKeys.includes(setup.bed)) throw new Error('Choose a valid bed surface in Orca setup.');
  const printer = loadedSettings(setup.printer, setup.resolved), process = loadedSettings(setup.process, setup.resolved);
  const nozzle = printer.nozzle_diameter;
  if (!Array.isArray(nozzle) || !nozzle.length || nozzle.length > 64 || nozzle.some(n => !Number.isFinite(Number(n)) || Number(n) <= 0)) throw new Error('The selected printer has invalid nozzle diameters.');
  const filaments = setup.filaments ?? [{ profile: setup.filament, color: defaultColor(loadedSettings(setup.filament, setup.resolved)), tool: 1 }];
  const issue = materialSlotsIssue({ ...setup.printer, nozzleDiameters: nozzle.map(String) }, setup.bed, filaments);
  if (issue) throw new Error(issue);
  const processIssue = processNozzleIssue(printer, process, filaments.map(s => s.tool));
  if (processIssue) throw new Error(processIssue);
  const materials = filaments.map(s => loadedSettings(s.profile, setup.resolved));
  const settings = combineProfiles(printer, process, materials);
  Object.assign(settings, { name: 'project_settings', printer_settings_id: setup.printer.name, print_settings_id: setup.process.name,
    filament_settings_id: filaments.map(s => s.profile.name), filament_ids: materials.map(m => m.filament_id ?? ''),
    filament_colour: filaments.map(s => s.color), filament_map: filaments.map(s => String(s.tool)),
    filament_map_mode: 'Manual', curr_bed_type: bedTypes[setup.bed] });
  // Physical nozzle arrays are independent of the number of logical colors.
  if (printer.physical_extruder_map !== undefined) {
    const map = printer.physical_extruder_map;
    if (!Array.isArray(map) || map.length !== nozzle.length || map.some(n => !Number.isInteger(Number(n)) || Number(n) < 0 || Number(n) >= nozzle.length) || new Set(map.map(Number)).size !== nozzle.length) throw new Error('The printer physical nozzle map is incomplete or invalid. Correct it in Orca before exporting.');
    settings.physical_extruder_map = structuredClone(map);
  } else settings.physical_extruder_map = nozzle.map((_, i) => String(i));
  const compatibilityAdjustments = ['Filament slots use explicit colors and nozzle mappings. Orca calculates project flushing defaults; review purge and wipe-tower settings before slicing.'];
  const printerDefaults = setup.resolved.find(p => p.id === setup.printer.id)?.projectDefaults;
  if (printerDefaults) {
    for (const key of ['extruder_type','nozzle_volume_type','nozzle_flush_dataset']) if (printerDefaults[key] !== undefined) {
      if (!Array.isArray(printerDefaults[key]) || (printerDefaults[key] as unknown[]).length !== nozzle.length) throw new Error(`Invalid Orca project default for ${key}. Rescan the printer profiles.`);
      settings[key] = structuredClone(printerDefaults[key]);
      compatibilityAdjustments.push(`${key}: existing/default Orca value serialized once per physical nozzle.`);
    }
  }
  if (nozzle.length > 1) for (const key of ['extruder_type','nozzle_volume_type','nozzle_flush_dataset']) {
    if (!Array.isArray(settings[key]) || (settings[key] as unknown[]).length !== nozzle.length) throw new Error(`Missing or incomplete per-nozzle ${key} values. Rescan Orca to load the installed application's project defaults.`);
  }
  // Never reuse a flushing matrix for a different palette or invent purge values.
  for (const key of ['flush_volumes_matrix','flush_volumes_vector','flush_multiplier','filament_nozzle_map','filament_volume_map']) delete settings[key];
  if (settings.extruder_printable_height === undefined || Array.isArray(settings.extruder_printable_height) && !settings.extruder_printable_height.length) {
    settings.extruder_printable_height = nozzle.map(() => '0');
    compatibilityAdjustments.push('Empty extruder_printable_height serialized as one Orca default per physical nozzle.');
  }
  if (Array.isArray(settings.extruder_printable_height) && settings.extruder_printable_height.length !== nozzle.length) throw new Error('The printer extruder printable-height array does not match its nozzle count. Correct the preset in Orca.');
  if (nozzle.length === 1 && filaments.length > 1 && String(printer.single_extruder_multi_material) !== '1') compatibilityAdjustments.push('The printer preset has no automatic filament switching. Configure manual color changes in Orca before slicing.');
  const originals = [printer, process, ...materials];
  if (setup.validation) {
    const checked = validatedProjectSettings(settings, printer, setup.validation, protectedProfileKeys(printer, process, materials));
    const changedIssue = processNozzleIssue(printer, checked.settings, filaments.map(s => s.tool));
    if (changedIssue) throw new Error(changedIssue);
    return { settings: checked.settings, originals, filaments, compatibilityAdjustments, validationReport: checked.review };
  }
  return { settings, originals, filaments, compatibilityAdjustments, validationReport: null };
}

export function modelColorExportIssue(model: ImportedModel) {
  if (model.colors && Object.keys(model.colors.layerFiles).length && (model.transform.rotation.slice(0, 2).some(n => Math.abs(n % 360) > .000001) || Math.abs(model.transform.scale[2] - 100) > .000001 || Math.abs(model.transform.position[2]) > .000001)) return 'Color-by-height data requires the original upright Z orientation, 100% Z scale and zero Z offset. Reset those fields or prepare the transformed project in Orca.';
  return '';
}

export function projectEntries(model: ImportedModel, setup: ExportSetup) {
  const fitIssue = placementIssue(model, setup.volume); if (fitIssue) throw new Error(fitIssue);
  const { settings, originals, filaments, compatibilityAdjustments, validationReport } = projectSettings(setup);
  const assignmentIssue = colorAssignmentIssue(model.colors, filaments.map(s => ({ profileId: s.profile.id, profileName: s.profile.name, color: s.color, tool: s.tool })), setup.partFilaments);
  if (assignmentIssue) throw new Error(assignmentIssue);
  const heightIssue = modelColorExportIssue(model); if (heightIssue) throw new Error(heightIssue);
  const nozzleIssue = nozzleAssignmentIssue(model,filaments,settings,setup.partFilaments); if (nozzleIssue) throw new Error(nozzleIssue);
  if (validationReport && model.colors?.layerKeys.some(key => JSON.stringify(settings[key]) !== JSON.stringify(originals[1][key]))) throw new Error('A proposed change conflicts with a retained height-specific setting. Review those changes in Orca.');
  const meshes: { id: number; objectIndex: number; name: string; filament: number; mesh: string }[] = [];
  let totalVertices = 0, totalTriangles = 0;
  const point = new Vector3();
  const lower = [Infinity, Infinity, Infinity], upper = [-Infinity, -Infinity, -Infinity];
  model.object.updateWorldMatrix(true, true);
  model.object.traverse(child => {
    if (!(child instanceof Mesh)) return;
    const vertices: string[] = [], triangles: string[] = [];
    const part = model.colors?.parts.find(p => p.key === child.userData.partKey);
    const partKey = part?.key ?? 'part-1', filament = setup.partFilaments?.[partKey] ?? part?.filament ?? 1;
    const paint = child.userData.paint as string[] | undefined;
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
        if (++totalVertices > 1500000) throw new Error('Export supports up to 1.5 million unique vertices.');
      }
      indexMap.push(mapped);
    }
    const reversed = child.matrixWorld.determinant() < 0;
    if (reversed && paint?.some(Boolean)) throw new Error('Mirrored painted components require preparation in Orca to preserve painted sub-triangles.');
    for (let index = 0; index < (indices?.count ?? positions.count); index += 3) {
      const corners = [0, 1, 2].map(offset => indices ? indices.getX(index + offset) : index + offset);
      if (corners.some(value => !Number.isInteger(value) || value < 0 || value >= positions.count)) throw new Error('The model has invalid triangle indices.');
      if (reversed) [corners[1], corners[2]] = [corners[2], corners[1]];
      const token = paint?.[index / 3];
      triangles.push(`<triangle v1="${indexMap[corners[0]]}" v2="${indexMap[corners[1]]}" v3="${indexMap[corners[2]]}"${token ? ` paint_color="${xml(token)}"` : ''}/>`);
      if (++totalTriangles > 500000) throw new Error('Export supports up to 500,000 triangles.');
    }
    meshes.push({ id: meshes.length+1, objectIndex: part?.objectIndex ?? 0, name: part?.name ?? model.fileName.replace(/\.[^.]+$/,''), filament,
      mesh: `<mesh><vertices>${vertices.join('')}</vertices><triangles>${triangles.join('')}</triangles></mesh>` });
  });
  if (!totalTriangles) throw new Error('Import a model with printable mesh geometry first.');
  const { minX, minY, width, depth, height } = setup.volume;
  const minimum = [minX, minY, 0], maximum = [minX + width, minY + depth, height];
  if (lower.some((value, axis) => value < minimum[axis] - 0.001 || upper[axis] > maximum[axis] + 0.001)) {
    throw new Error('The model extends outside the selected printer’s build bounds. Move or scale it to fit, or choose a suitable printer.');
  }
  const name = xml(model.fileName.replace(/\.[^.]+$/, ''));
  const identity = '1 0 0 0 1 0 0 0 1 0 0 0';
  const objects = [...new Set(meshes.map(m => m.objectIndex))].map((index,i) => ({ id: meshes.length+i+1, parts: meshes.filter(m => m.objectIndex === index) }));
  const entries: Record<string,string> = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="application/octet-stream"/><Default Extension="json" ContentType="application/json"/></Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="model" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`,
    '3D/3dmodel.model': `<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Application">AutoSlicer</metadata><metadata name="BambuStudio:3mfVersion">1</metadata><metadata name="BambuStudio:MmPaintingVersion">0</metadata><metadata name="Title">${name}</metadata><resources>${meshes.map(m => `<object id="${m.id}" type="model">${m.mesh}</object>`).join('')}${objects.map(o => `<object id="${o.id}" type="model"><components>${o.parts.map(p => `<component objectid="${p.id}"/>`).join('')}</components></object>`).join('')}</resources><build>${objects.map(o => `<item objectid="${o.id}" transform="${identity}" printable="1"/>`).join('')}</build></model>`,
    'Metadata/model_settings.config': `<?xml version="1.0" encoding="UTF-8"?><config>${objects.map(o => `<object id="${o.id}"><metadata key="name" value="${name}"/><metadata key="extruder" value="${o.parts[0].filament}"/>${o.parts.map(p => `<part id="${p.id}" subtype="normal_part"><metadata key="name" value="${xml(p.name)}"/><metadata key="extruder" value="${p.filament}"/><metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/></part>`).join('')}</object>`).join('')}<plate><metadata key="plater_id" value="1"/><metadata key="plater_name" value="AutoSlicer"/><metadata key="locked" value="false"/><metadata key="filament_map_mode" value="Manual"/><metadata key="filament_maps" value="${filaments.map(s => s.tool).join(' ')}"/>${objects.map(o => `<model_instance><metadata key="object_id" value="${o.id}"/><metadata key="instance_id" value="0"/></model_instance>`).join('')}</plate></config>`,
    'Metadata/project_settings.config': JSON.stringify(settings, null, 2),
    // Preserve even colliding unknown profile fields without exposing local profile paths/accounts.
    'Metadata/autoslicer_base_profiles.json': JSON.stringify({ mode: validationReport ? 'Offline mock recommendations and exact overrides, revalidated at export' : 'Unchanged base profiles; no optimization or manual overrides applied',
      validationReport, compatibilityAdjustments, printer: originals[0], process: originals[1], filament: originals[2], filaments: originals.slice(2),
      originalFilamentProfiles: filaments.map(s => { const p = setup.resolved.find(p => p.id === s.profile.id)!; return { settings:p.originalSettings ?? p.settings, defaultsApplied:p.defaultsApplied ?? [] }; }),
      filamentSlots: filaments.map(s => ({ profile: s.profile.name,color:s.color,nozzle:s.tool })), parts: meshes.map(m => ({name:m.name,filament:m.filament})), retainedHeightFiles: Object.keys(model.colors?.layerFiles ?? {}) }, null, 2)
  };
  Object.assign(entries, model.colors?.layerFiles ?? {});
  return entries;
}

export async function generateProject(model: ImportedModel, setup: ExportSetup): Promise<Uint8Array> {
  const files = Object.fromEntries(Object.entries(projectEntries(model, setup)).map(([path, content]) => [path, strToU8(content)]));
  return new Promise((resolve, reject) => zip(files, { level: 6 }, (error, data) => {
    if (error) reject(new Error('Could not package the 3MF project.'));
    else if (data.length > 64 * 1024 * 1024) reject(new Error('The exported project exceeds the current 64 MB limit.'));
    else resolve(data);
  }));
}
