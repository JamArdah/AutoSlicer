import test from 'node:test';
import assert from 'node:assert/strict';
import { DOMParser } from '@xmldom/xmldom';
import { unzipSync,strFromU8,zipSync,strToU8 } from 'three/examples/jsm/libs/fflate.module.js';
import { importModelFile } from '../src/lib/modelImport.ts';
import { projectEntries,projectSettings,generateProject } from '../src/lib/projectExport.ts';
import { applyModelTransform } from '../src/lib/modelTransform.ts';
import { paintSlots } from '../src/lib/modelColors.ts';
import { colorSetup,colorFixture } from './color-fixtures.mjs';
import { encodeProject,decodeProject,defaultProjectInputs } from '../src/lib/projectFile.ts';
import { loadRegistry } from '../src/lib/settingRegistry.ts';
import { validateSetting } from '../src/lib/settingValidation.ts';
globalThis.DOMParser = DOMParser;
const imported = async (options) => importModelFile(new File([await colorFixture(options)],'colors.3mf'));

for (const nozzles of [1,4]) for (const count of [1,2]) test(`${count} color(s) / ${nozzles} nozzle(s): Orca arrays, assignments and editable project round trip`,async () => {
  let model = await imported({painted:count > 1});
  const setup = colorSetup(nozzles,count);
  if (count === 1) { model.colors.slots = model.colors.slots.slice(0,1); setup.partFilaments = {'part-1':1,'part-2':1}; }
  if (nozzles === 4 && count === 1) setup.filaments[0].tool = 3;
  const before = JSON.stringify(setup.resolved);
  const entries = projectEntries(model,setup), settings = JSON.parse(entries['Metadata/project_settings.config']);
  assert.equal(settings.filament_colour.length,count); assert.equal(settings.nozzle_temperature.length,count);
  assert.equal(settings.nozzle_diameter.length,nozzles); assert.equal(settings.extruder_offset.length,nozzles); assert.equal(settings.extruder_printable_height.length,nozzles);
  assert.deepEqual(settings.filament_map,setup.filaments.map(s => String(s.tool)));
  assert.match(entries['Metadata/model_settings.config'],new RegExp(`filament_maps" value="${setup.filaments.map(s => s.tool).join(' ')}"`));
  assert.equal(settings.nozzle_temperature[0],'210'); if (count > 1) assert.equal(settings.nozzle_temperature[1],'220');
  const again = await importModelFile(new File([await generateProject(model,setup)],'export.3mf'));
  assert.equal(again.meshCount,2); assert.deepEqual(again.colors.slots.map(s => s.tool),setup.filaments.map(s => s.tool));
  assert.deepEqual(again.colors.parts.map(p => p.filament),count === 1 ? [1,1] : [1,2]);
  assert.equal(again.triangleCount,model.triangleCount); model.dimensionsMm.forEach((v,i) => assert.ok(Math.abs(v-again.dimensionsMm[i]) < 1e-4));
  if (count > 1) { assert.match(entries['3D/3dmodel.model'],/paint_color="841"/); assert.deepEqual(again.colors.usedPaintSlots,[1,2]); }
  const inputs = {...defaultProjectInputs(),filamentSlots:setup.filaments.map(s => ({profileId:s.profile.id,profileName:s.profile.name,color:s.color,tool:s.tool})),partFilaments:setup.partFilaments ?? {}};
  const portable = await encodeProject(model,{inputs,setup:{selection:{machine:'printer',filament:'PLA',process:'process',bed:setup.bed},names:{machine:'Fixture printer',filament:'Fixture PLA',process:'Fixture process'}},overrides:[],review:null});
  assert.deepEqual((await decodeProject(portable)).manifest.inputs.filamentSlots,inputs.filamentSlots);
  assert.equal(JSON.stringify(setup.resolved),before,'source profile arrays remain unchanged');
});
test('production components with repeated local object IDs retain separate meshes; units and transforms stay correct',async () => {
  const model = await imported({duplicateIds:true}); assert.equal(model.meshCount,2); assert.deepEqual(model.dimensionsMm.map(Math.round),[45,10,5]);
  const inch = await imported({unit:'inch'}); inch.dimensionsMm.forEach((v,i) => assert.ok(Math.abs(v-[45,10,5][i]*25.4) < 1e-3));
  const rotated = applyModelTransform(model,{position:[0,0,0],rotation:[30,0,90],scale:[100,100,100]});
  assert.match(projectEntries(rotated,colorSetup(4,2))['3D/3dmodel.model'],/paint_color="841"/);
});
test('color-by-height survives export exactly and unsafe Z edits block rather than move its bands',async () => {
  let model = await imported({height:true,painted:false}); const setup = colorSetup(4,2);
  const original = model.colors.layerFiles['Metadata/layer_config_ranges.xml'];
  assert.equal(projectEntries(model,setup)['Metadata/layer_config_ranges.xml'],original);
  model = applyModelTransform(model,{position:[4,5,0],rotation:[0,0,90],scale:[100,100,100]});
  assert.equal(projectEntries(model,setup)['Metadata/layer_config_ranges.xml'],original);
  model = applyModelTransform(model,{...model.transform,scale:[100,100,150]});
  assert.throws(() => projectEntries(model,setup),/Color-by-height/);
});
test('missing slots, invalid nozzle maps, conflicting filament structures and incompatible bed fail closed',async () => {
  const model = await imported(); const setup = colorSetup(4,2);
  assert.throws(() => projectEntries(model,{...setup,filaments:setup.filaments.slice(0,1)}),/missing filament|available filament/);
  setup.filaments[1].tool = 5; assert.throws(() => projectSettings(setup),/available nozzle/); setup.filaments[1].tool = 2;
  setup.filaments[1].profile.bedKeys = []; assert.throws(() => projectSettings(setup),/bed surface/); setup.filaments[1].profile.bedKeys = [setup.bed];
  setup.resolved[3].settings.unknown_shared = 'different'; assert.throws(() => projectSettings(setup),/Cannot safely combine/); setup.resolved[3].settings.unknown_shared = 'preserve';
  setup.resolved[0].settings.physical_extruder_map = ['0']; assert.throws(() => projectSettings(setup),/physical nozzle map/);
});
test('paint wire format bounds, malformed references, cycles and multiple plates fail before replacing a project',async () => {
  assert.deepEqual(paintSlots('4'),[1]); assert.deepEqual(paintSlots('8'),[2]); assert.deepEqual(paintSlots('1C'),[4]); assert.deepEqual(paintSlots('841'),[1,2]);
  for (const p of ['C','Z','44','D','0'.repeat(65537)]) assert.throws(() => paintSlots(p));
  await assert.rejects(imported({paint:'1C'}),/missing filament/);
  const files = unzipSync(await colorFixture());
  files['Metadata/model_settings.config'] = strToU8(strFromU8(files['Metadata/model_settings.config']).replace('</config>','<plate/></config>'));
  await assert.rejects(importModelFile(new File([zipSync(files)],'bad.3mf')),/multiple plates/);
  files['Metadata/model_settings.config'] = strToU8('<config/>');
  files['3D/3dmodel.model'] = strToU8(strFromU8(files['3D/3dmodel.model']).replace('objectid="1" p:path="/3D/Objects/a.model"','objectid="10"'));
  await assert.rejects(importModelFile(new File([zipSync(files)],'cycle.3mf')),/Cyclic/);
});
test('print optimization checks all nozzle limits and cannot change a printer or filament setting',() => {
  const entry = {orca_key:'layer_height',display_name:'Fixture layer',category:'Fixture',profile_scope:'process',value_type:'number',evaluation_tier:'core',simple_description:'Fixture',tags:[],requires_validation:true,orca_format:'string',validation_rules:['printer_ratio'],printer_limit:{key:'nozzle_diameter',max_ratio:.75},orca_allowed_range:{min:.01,max:1}};
  assert.equal(validateSetting(entry,.25,{nozzle_diameter:['0.4','0.2']}).valid,false);
  assert.equal(validateSetting(entry,.1,{nozzle_diameter:['0.4','0.2']}).valid,true);
  const settings = colorSetup(4,2);
  const printerEntry = {...entry,orca_key:'single_extruder_multi_material',value_type:'boolean',orca_format:'boolean-string',printer_limit:undefined,validation_rules:[],orca_allowed_range:null};
  settings.validation = {registry:loadRegistry({registry_version:'fixture',test_only:false,known_setting_count:1,supported_orca_versions:['2.4.2']},[printerEntry]),overrides:[],recommendations:[{key:printerEntry.orca_key,value:true,reason:'test'}],deep:true,triggers:[],orcaVersion:'2.4.2'};
  assert.throws(() => projectSettings(settings),/cannot be optimized/);
  const runtimeEntry = {...printerEntry,orca_key:'extruder_type',value_type:'list',orca_format:'native'};
  settings.validation.registry = loadRegistry({registry_version:'fixture',test_only:false,known_setting_count:1,supported_orca_versions:['2.4.2']},[runtimeEntry]);
  settings.validation.recommendations = [{key:'extruder_type',value:['Bowden','Bowden','Bowden','Bowden'],reason:'test protected runtime field'}];
  assert.throws(() => projectSettings(settings),/cannot be optimized/);
});

test('multi-nozzle serialization requires complete runtime defaults; duplicate used mappings and mixed layer limits block export',async () => {
  const model = await imported(), setup = colorSetup(4,2);
  const defaults = setup.resolved[0].projectDefaults;
  delete setup.resolved[0].projectDefaults;
  assert.throws(() => projectSettings(setup),/per-nozzle/);
  setup.resolved[0].projectDefaults = defaults;
  setup.filaments[1].tool = 1;
  assert.throws(() => projectEntries(model,setup),/Two used colors/);
  setup.filaments[1].tool = 2;
  setup.resolved[0].settings.nozzle_diameter = ['0.4','0.2','0.4','0.4'];
  setup.resolved[0].settings.max_layer_height[1] = '0.16';
  assert.throws(() => projectSettings(setup),/outside nozzle 2/);
});
test('oversized declared mesh XML fails before DOM allocation',async () => {
  const files = unzipSync(await colorFixture());
  files['3D/Objects/a.model'] = strToU8('<model>'+ '<triangle v1="0" v2="1" v3="2"/>'.repeat(500001) + '</model>');
  await assert.rejects(importModelFile(new File([zipSync(files)],'large.3mf')),/500,000 triangles/);
});
