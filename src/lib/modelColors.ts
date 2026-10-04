import { BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, DoubleSide } from 'three';
import { unzipSync, strFromU8 } from 'three/examples/jsm/libs/fflate.module.js';

export type FilamentSlot = { profileId: string; profileName: string; color: string; tool: number };
export type ModelPart = { key: string; name: string; filament: number; objectIndex: number; painted: boolean };
export type ModelColors = { slots: { name: string; color: string; tool: number }[]; parts: ModelPart[];
  usedPaintSlots: number[]; layerFiles: Record<string, string>; layerSlots: number[]; layerKeys: string[] };
export const validColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const children = (node: Element | undefined, name: string) => Array.from(node?.childNodes ?? []).filter((n): n is Element => n.nodeType === 1 && (n as Element).localName === name);
const descendants = (node: Document | Element, name: string) => Array.from(node.getElementsByTagName('*')).filter(n => n.localName === name);
export function readXml(text: string) {
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error('3MF XML entity declarations are unsupported.');
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (!doc.documentElement || descendants(doc, 'parsererror').length) throw new Error('The 3MF contains malformed XML.');
  return doc;
}
function integer(value: string | null, label: string) {
  if (!value || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) throw new Error(`Invalid 3MF ${label}.`);
  return Number(value);
}
function transform(value: string | null) {
  if (!value) return new Matrix4();
  const a = value.trim().split(/\s+/).map(Number);
  if (a.length !== 12 || a.some(n => !Number.isFinite(n))) throw new Error('Invalid 3MF component transform.');
  const m = new Matrix4().set(a[0], a[3], a[6], a[9], a[1], a[4], a[7], a[10], a[2], a[5], a[8], a[11], 0, 0, 0, 1);
  if (Math.abs(m.determinant()) < 1e-12) throw new Error('A 3MF component has a singular transform.');
  return m;
}
// Paint trees are reversed hexadecimal nibbles. Validate the wire format and
// referenced slots; retain the original string and triangle winding on export.
export function paintSlots(token: string) {
  if (!/^[0-9a-f]+$/i.test(token) || token.length > 65536) throw new Error('Invalid or oversized 3MF color painting.');
  const nibbles = [...token].reverse().map(n => parseInt(n, 16));
  let i = 0, pending = 1; const slots = new Set<number>();
  const take = () => { if (i >= nibbles.length) throw new Error('Truncated 3MF color painting.'); return nibbles[i++]; };
  while (pending > 0) {
    const n = take(), split = n & 3; pending--;
    if (split) {
      if (split !== 3 && (n >> 2) === 3) throw new Error('Invalid 3MF paint split.');
      pending += split + 1;
    } else {
      let state = n >> 2;
      if (state === 3) { const extended = take(); state = extended === 15 ? take() + 18 : extended + 3; }
      if (state) slots.add(state);
    }
  }
  if (i !== nibbles.length) throw new Error('Unexpected trailing 3MF color painting.');
  return [...slots];
}

export function parseColorModel(buffer: ArrayBuffer): { object: Group; colors: ModelColors; warnings: string[] } {
  const files = unzipSync(new Uint8Array(buffer));
  // Enforce limits before allocating DOM nodes for very large mesh XML.
  // Native browsers are leaner than test DOMs, but neither should parse a mesh
  // that the viewer/exporter will subsequently reject as oversized.
  let declaredTriangles = 0, declaredVertices = 0;
  for (const [name, bytes] of Object.entries(files)) if (name.endsWith('.model')) {
    const text = strFromU8(bytes);
    for (const _match of text.matchAll(/<(?:[\w.-]+:)?triangle(?=[\s/>])/g)) if (++declaredTriangles > 500000) throw new Error('This model exceeds 500,000 triangles. Simplify it in Orca before importing.');
    for (const _match of text.matchAll(/<(?:[\w.-]+:)?vertex(?=[\s/>])/g)) if (++declaredVertices > 1500000) throw new Error('This model exceeds 1.5 million vertices. Simplify it before importing.');
  }
  const docs = new Map<string, Document>();
  const path = (value: string) => {
    const p = value.replace(/^\//, '');
    if (!p.startsWith('3D/') || p.includes('..') || p.includes('\\') || !p.endsWith('.model') || !files[p]) throw new Error('Missing or unsafe 3MF component path.');
    return p;
  };
  const doc = (p: string) => {
    if (!docs.has(p)) docs.set(p, readXml(strFromU8(files[path(p)])));
    return docs.get(p)!;
  };
  let rootPath = '3D/3dmodel.model';
  if (files['_rels/.rels']) {
    const rels = descendants(readXml(strFromU8(files['_rels/.rels'])), 'Relationship').filter(n => n.getAttribute('Type')?.endsWith('/3dmodel'));
    if (rels.length !== 1) throw new Error('3MF must have one root model relationship.');
    rootPath = path(rels[0].getAttribute('Target') ?? '');
  }
  const root = doc(rootPath);
  const units: Record<string, number> = { micron: .001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 };
  const unit = units[root.documentElement.getAttribute('unit') || 'millimeter'];
  if (!unit) throw new Error('Unsupported 3MF model unit.');
  let settings: Record<string, unknown> = {};
  if (files['Metadata/project_settings.config']) {
    try { settings = JSON.parse(strFromU8(files['Metadata/project_settings.config'])); } catch { throw new Error('Malformed Orca project settings.'); }
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) throw new Error('Malformed Orca project settings.');
  }
  const names = settings.filament_settings_id, palette = settings.filament_colour;
  const colors: ModelColors = { slots: [], parts: [], usedPaintSlots: [], layerFiles: {}, layerSlots: [], layerKeys: [] };
  if (Array.isArray(palette) && palette.length) {
    if (palette.length > 64 || palette.some(c => !validColor(c))) throw new Error('The 3MF filament palette is invalid or exceeds 64 colors.');
    colors.slots = palette.map((color, i) => ({ name: Array.isArray(names) && typeof names[i] === 'string' ? names[i] : '', color, tool: 1 }));
  }
  const config = files['Metadata/model_settings.config'] ? readXml(strFromU8(files['Metadata/model_settings.config'])) : null;
  const meta = (node: Element, key: string) => children(node, 'metadata').find(n => n.getAttribute('key') === key)?.getAttribute('value');
  const plates = config ? descendants(config, 'plate') : [];
  if (plates.length > 1) throw new Error('This 3MF contains multiple plates. Export the required single plate from Orca before importing it.');
  if (plates.length) {
    const maps = (meta(plates[0], 'filament_maps') || '').trim().split(/\s+/).filter(Boolean).map(Number);
    if (maps.length) {
      if (maps.length !== colors.slots.length || maps.some(n => !Number.isInteger(n) || n < 1 || n > 64)) throw new Error('Invalid 3MF plate filament-to-nozzle mapping.');
      colors.slots.forEach((slot, i) => { slot.tool = maps[i]; });
    }
  }
  if (!plates.length && Array.isArray(settings.filament_map)) colors.slots.forEach((slot, i) => { slot.tool = Number((settings.filament_map as unknown[])[i] ?? 1); });
  // Preserve color-by-height data. Full slicing, custom G-code and modifiers are
  // outside this companion's workflow; reject these rather than discard them.
  for (const key of ['Metadata/layer_config_ranges.xml', 'Metadata/custom_gcode_per_layer.xml']) {
    if (!files[key]) continue;
    const text = strFromU8(files[key]), parsed = readXml(text);
    const opts = descendants(parsed, 'option');
    const layers = descendants(parsed, 'layer');
    for (const range of descendants(parsed,'range')) {
      const min = range.getAttribute('min_z'), max = range.getAttribute('max_z');
      if (min === null || max === null || !Number.isFinite(Number(min)) || !Number.isFinite(Number(max)) || Number(min) < 0 || Number(max) <= Number(min)) throw new Error('Invalid color-by-height range.');
    }
    for (const layer of layers) if (!layer.hasAttribute('top_z') || !Number.isFinite(Number(layer.getAttribute('top_z'))) || Number(layer.getAttribute('top_z')) < 0) throw new Error('Invalid layer color-change height.');
    if (layers.some(n => n.hasAttribute('gcode') && !['M600','M601','tool_change'].includes(n.getAttribute('gcode')!)) || layers.some(n => n.hasAttribute('type') && !['0','1','2'].includes(n.getAttribute('type')!))) throw new Error('This project contains custom layer commands. Prepare those in Orca to preserve their behavior.');
    for (const option of opts) {
      const k = option.getAttribute('opt_key') ?? '';
      if (k === 'extruder') colors.layerSlots.push(integer(option.textContent, 'height filament slot'));
      else if (k === 'layer_height') { if (!Number.isFinite(Number(option.textContent)) || Number(option.textContent) <= 0) throw new Error('Invalid height-specific layer height.'); colors.layerKeys.push(k); }
      else throw new Error(`Unsupported height-specific setting ${k}. Prepare this project in Orca.`);
    }
    for (const layer of layers) if (Number(layer.getAttribute('extruder')) > 0) colors.layerSlots.push(integer(layer.getAttribute('extruder'), 'layer filament slot'));
    if (opts.length || layers.length) colors.layerFiles[key] = text;
  }
  if (files['Metadata/layer_heights_profile.txt'] && strFromU8(files['Metadata/layer_heights_profile.txt']).trim()) throw new Error('Variable layer-height profiles require preparation in Orca.');
  const paintedSlots = new Set<number>(); let triangleCount = 0, vertexCount = 0, nodes = 0;
  const result = new Group(); result.scale.setScalar(unit);
  const objectsConfig = config ? children(config.documentElement, 'object') : [];
  const addObject = (p: string, id: string, matrix: Matrix4, stack: string[], objectIndex: number, inherited: number, owner: Element | undefined) => {
    const key = `${p}#${id}`;
    if (stack.includes(key) || stack.length > 64 || ++nodes > 10000) throw new Error('Cyclic or excessive 3MF component hierarchy.');
    const d = doc(p);
    if ((d.documentElement.getAttribute('unit') || 'millimeter') !== (root.documentElement.getAttribute('unit') || 'millimeter')) throw new Error('Mixed units across 3MF components are unsupported.');
    const resources = children(d.documentElement, 'resources')[0];
    if (!resources) throw new Error('3MF resources are missing.');
    const objects = children(resources, 'object').filter(n => n.getAttribute('id') === id);
    if (objects.length !== 1) throw new Error('Missing or duplicate 3MF object identifier.');
    const object = objects[0], meshNode = children(object, 'mesh')[0], components = children(object, 'components')[0];
    if (meshNode && components || !meshNode && !components) throw new Error('Unsupported 3MF object geometry.');
    const partMeta = owner && children(owner, 'part').find(n => n.getAttribute('id') === id);
    if (partMeta?.getAttribute('subtype') && partMeta.getAttribute('subtype') !== 'normal_part') throw new Error('Modifier and support meshes require preparation in Orca.');
    for (const m of [...(owner ? children(owner, 'metadata') : []), ...(partMeta ? children(partMeta, 'metadata') : [])]) {
      const k = m.getAttribute('key') ?? '';
      if (!['name','extruder','matrix','source_file','source_object_id','source_volume_id','source_offset_x','source_offset_y','source_offset_z'].includes(k)) throw new Error(`Unsupported part-specific setting ${k}. Prepare this project in Orca.`);
    }
    const assignment = Number(partMeta && meta(partMeta, 'extruder') || inherited);
    if (!Number.isInteger(assignment) || assignment < 0 || assignment > 64) throw new Error('Invalid part filament assignment.');
    const filament = assignment || 1;
    if (components) {
      for (const c of children(components, 'component')) {
        const target = Array.from(c.attributes).find(a => a.localName === 'path')?.value;
        addObject(target ? path(target) : p, String(integer(c.getAttribute('objectid'), 'component id')), matrix.clone().multiply(transform(c.getAttribute('transform'))), [...stack, key], objectIndex, filament, owner);
      }
      return;
    }
    const verts = children(children(meshNode!, 'vertices')[0], 'vertex');
    const tris = children(children(meshNode!, 'triangles')[0], 'triangle');
    triangleCount += tris.length; vertexCount += verts.length;
    if (triangleCount > 500000 || vertexCount > 1500000) throw new Error('3MF geometry exceeds the 500,000 triangle / 1.5 million vertex limit.');
    const positions = verts.flatMap(v => ['x','y','z'].map(axis => { const raw = v.getAttribute(axis); const n = raw === null || !raw.trim() ? NaN : Number(raw); if (!Number.isFinite(n)) throw new Error('Invalid 3MF vertex.'); return n; }));
    const paint: string[] = [];
    const indexes = tris.flatMap(t => {
      const token = t.getAttribute('paint_color') || '';
      if (token) paintSlots(token).forEach(s => paintedSlots.add(s));
      if (t.hasAttribute('pid') || object.hasAttribute('pid')) throw new Error('Standard 3MF material resources are not Orca filament assignments. Convert this file to an Orca project to retain its colors.');
      if (t.hasAttribute('face_property') || t.hasAttribute('paint_supports') || t.hasAttribute('paint_seam')) throw new Error('Support/seam face data requires preparation in Orca.');
      paint.push(token);
      return ['v1','v2','v3'].map(k => { const n = integer(t.getAttribute(k), 'triangle index'); if (n >= verts.length) throw new Error('3MF triangle references a missing vertex.'); return n; });
    });
    const geometry = new BufferGeometry(); geometry.setAttribute('position', new Float32BufferAttribute(positions, 3)); geometry.setIndex(indexes); geometry.computeVertexNormals();
    const name = partMeta && meta(partMeta, 'name') || owner && meta(owner, 'name') || object.getAttribute('name') || `Part ${colors.parts.length + 1}`;
    const part: ModelPart = { key: `part-${colors.parts.length + 1}`, name, filament, objectIndex, painted: paint.some(Boolean) };
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: colors.slots[filament - 1]?.color || '#18cfc3', roughness: .62, metalness: .04, side: DoubleSide }));
    mesh.name = name; mesh.matrixAutoUpdate = false; mesh.matrix.copy(matrix); mesh.userData.partKey = part.key; mesh.userData.paint = paint;
    result.add(mesh); colors.parts.push(part);
  };
  const build = children(root.documentElement, 'build')[0];
  if (!build) throw new Error('3MF build is missing.');
  const items = children(build, 'item');
  if (items.some(i => i.getAttribute('printable') === '0')) throw new Error('This 3MF contains non-printable build objects. Export only the intended printable plate from Orca.');
  items.forEach((item, i) => {
    const id = String(integer(item.getAttribute('objectid'), 'build id'));
    const owner = objectsConfig.find(o => o.getAttribute('id') === id);
    addObject(rootPath, id, transform(item.getAttribute('transform')), [], i, Number(owner && meta(owner, 'extruder') || 1), owner);
  });
  colors.usedPaintSlots = [...paintedSlots];
  if ((colors.usedPaintSlots.length || colors.layerSlots.length) && !colors.slots.length) throw new Error('This colored 3MF has no filament palette. Export it as a complete Orca project first.');
  if ([...colors.usedPaintSlots, ...colors.layerSlots, ...colors.parts.map(p => p.filament)].some(s => colors.slots.length ? s > colors.slots.length : s > 1)) throw new Error('3MF color assignment references a missing filament slot.');
  const warnings = ['Part, painted-color and supported height assignments are retained. Original print settings are replaced by your selected Orca presets.'];
  if (colors.usedPaintSlots.length) warnings.push('Painted sub-triangles are preserved for Orca. The viewer shows part base colors; it is not a slicing or painting preview.');
  if (Object.keys(colors.layerFiles).length) warnings.push('This model has color-by-height data. Keep its upright Z orientation, Z scale and Z position to preserve those heights.');
  return { object: result, colors, warnings };
}

export function colorAssignmentIssue(colors: ModelColors | undefined, slots: FilamentSlot[], parts: Record<string, number> = {}) {
  if (!slots.length || slots.length > 64) return 'Choose between 1 and 64 filament slots.';
  if (slots.some(s => !validColor(s.color))) return 'Every filament slot needs a valid preview color.';
  if (colors) {
    if (colors.usedPaintSlots.some(s => s > slots.length) || colors.layerSlots.some(s => s > slots.length)) return 'An imported paint or height assignment references a missing filament slot.';
    if (colors.parts.some(p => { const n = parts[p.key] ?? p.filament; return !Number.isInteger(n) || n < 1 || n > slots.length; })) return 'Assign every model part to an available filament slot.';
    if (Object.keys(parts).some(key => !colors.parts.some(p => p.key === key))) return 'A saved filament assignment references an unavailable part.';
  } else if (Object.keys(parts).some(k => k !== 'part-1') || parts['part-1'] !== undefined && (!Number.isInteger(parts['part-1']) || parts['part-1'] < 1 || parts['part-1'] > slots.length)) return 'Invalid STL filament assignment.';
  return '';
}
