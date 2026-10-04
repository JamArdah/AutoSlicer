import { BoxGeometry, Mesh } from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { zipSync, strToU8 } from 'three/examples/jsm/libs/fflate.module.js';
import { importModelFile } from '../src/lib/modelImport.ts';
import { projectEntries } from '../src/lib/projectExport.ts';

export function colorSetup(nozzles = 1, count = 1) {
  const profile = (id,scope) => ({id,name:`Fixture ${id}`,scope,source:'user',account:'fixture',vendor:'fixture',issue:null,compatiblePrinters:[],compatibilityCondition:'',nozzleDiameters:scope === 'machine' ? Array(nozzles).fill('0.4') : [],bedKeys:['textured_plate_temp'],material:['PLA'],chain:[]});
  const printer = profile('printer','machine'), process = profile('process','process'), filament = profile('PLA','filament'), second = profile('PLA2','filament');
  return {printer,process,filament,volume:{width:256,depth:256,height:256,minX:0,minY:0,polygon:[[0,0],[256,0],[256,256],[0,256]]},bed:'textured_plate_temp',
    filaments:Array.from({length:count},(_,i) => ({profile:i ? second : filament,color:i ? '#0000FF' : '#FF0000',tool:nozzles === 1 ? 1 : i + 1})),
    resolved:[{id:printer.id,projectDefaults:{extruder_type:Array(nozzles).fill('Direct Drive'),nozzle_volume_type:Array(nozzles).fill('Standard'),nozzle_flush_dataset:Array(nozzles).fill('0')},settings:{nozzle_diameter:Array(nozzles).fill('0.4'),extruder_offset:Array(nozzles).fill('0x0'),single_extruder_multi_material:nozzles === 1 ? '1' : '0',extruder_printable_height:[],min_layer_height:Array(nozzles).fill('0.08'),max_layer_height:Array(nozzles).fill('0.32')}},
      {id:process.id,settings:{layer_height:'0.2',sparse_infill_density:'15%'}},
      {id:filament.id,settings:{filament_type:['PLA'],nozzle_temperature:['210'],textured_plate_temp:['55'],filament_id:'fixture-a',unknown_shared:'preserve'}},
      {id:second.id,settings:{filament_type:['PLA'],nozzle_temperature:['220'],textured_plate_temp:['60'],filament_id:'fixture-b',unknown_shared:'preserve'}}]};
}
export async function colorFixture({painted = true,height = false,duplicateIds = false,unit = 'millimeter',paint = '841'} = {}) {
  const stl = new STLExporter().parse(new Mesh(new BoxGeometry(20,10,5)));
  const m = await importModelFile(new File([stl],'fixture.stl'));
  const entries = projectEntries(m,colorSetup());
  const mesh = entries['3D/3dmodel.model'].match(/<mesh>.*?<\/mesh>/s)[0];
  const paintedMesh = (token) => painted ? mesh.replace('<triangle ',`<triangle paint_color="${token}" `) : mesh;
  const id2 = duplicateIds ? 1 : 2;
  const model = (id,contents) => `<model unit="${unit}" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><object id="${id}" type="model">${contents}</object></resources></model>`;
  entries['3D/Objects/a.model'] = model(1,paintedMesh(paint));
  entries['3D/Objects/b.model'] = model(id2,paintedMesh('8'));
  entries['3D/3dmodel.model'] = `<model unit="${unit}" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06"><resources><object id="10" type="model"><components><component objectid="1" p:path="/3D/Objects/a.model"/><component objectid="${id2}" p:path="/3D/Objects/b.model" transform="1 0 0 0 1 0 0 0 1 25 0 0"/></components></object></resources><build><item objectid="10"/></build></model>`;
  entries['Metadata/project_settings.config'] = JSON.stringify({filament_settings_id:['Fixture PLA','Fixture PLA2'],filament_colour:['#FF0000','#0000FF'],filament_map:['1','1']});
  entries['Metadata/model_settings.config'] = `<config><object id="10"><metadata key="name" value="Two parts"/><metadata key="extruder" value="1"/><part id="1" subtype="normal_part"><metadata key="name" value="Left"/><metadata key="extruder" value="1"/></part>${duplicateIds ? '' : '<part id="2" subtype="normal_part"><metadata key="name" value="Right"/><metadata key="extruder" value="2"/></part>'}</object><plate><metadata key="plater_id" value="1"/><metadata key="filament_maps" value="1 2"/><model_instance><metadata key="object_id" value="10"/><metadata key="instance_id" value="0"/></model_instance></plate></config>`;
  if (height) entries['Metadata/layer_config_ranges.xml'] = '<objects><object id="1"><range min_z="0.5" max_z="1.5"><option opt_key="extruder">2</option><option opt_key="layer_height">0.08</option></range></object></objects>';
  return zipSync(Object.fromEntries(Object.entries(entries).map(([p,c]) => [p,strToU8(c)])));
}
