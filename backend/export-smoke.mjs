// Windows smoke check using this machine's real read-only Orca profiles and AutoSlicer-owned test geometry.
import { mkdir, writeFile } from 'node:fs/promises';
import { BoxGeometry, Mesh, SphereGeometry } from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { zipSync, strToU8 } from 'three/examples/jsm/libs/fflate.module.js';
import { readOrca } from './orca-dev.mjs';
import { importModelFile } from '../src/lib/modelImport.ts';
import { projectEntries } from '../src/lib/projectExport.ts';

const catalog = await readOrca({ action: 'scan' });
const find = (scope, name) => {
  const profile = catalog.profiles.find(profile => profile.scope === scope && profile.name === name && profile.source !== 'user' && !profile.issue);
  if (!profile) throw new Error(`Required smoke-test profile unavailable: ${name}`);
  return profile;
};
const printer = find('machine', 'Bambu Lab P1S 0.4 nozzle');
const filament = find('filament', 'Bambu PLA Basic @BBL X1C');
const process = find('process', '0.20mm Standard @BBL X1C');
const { profiles: resolved } = await readOrca({ action: 'resolve', appPath: catalog.appPath, configPath: catalog.configPath, ids: [printer.id, filament.id, process.id] });
const setup = { printer, filament, process, volume: printer.buildVolume, bed: 'textured_plate_temp', resolved };
const folder = new URL('../.validation/', import.meta.url);
await mkdir(folder, { recursive: true });
for (const [name, geometry] of [['AutoSlicer-box', new BoxGeometry(60, 30, 10)], ['AutoSlicer-sphere', new SphereGeometry(15, 48, 32)]]) {
  const stl = new STLExporter().parse(new Mesh(geometry));
  await writeFile(new URL(`${name}.stl`, folder), stl);
  const model = await importModelFile(new File([stl], `${name}.stl`));
  const entries = projectEntries(model, setup);
  await writeFile(new URL(`${name}.3mf`, folder), zipSync(Object.fromEntries(Object.entries(entries).map(([path, value]) => [path, strToU8(value)]))));
  console.log(`${name}: ${model.dimensionsMm.join(' × ')} mm, ${model.triangleCount} triangles; ${printer.name}, ${filament.name}, ${process.name}, Textured PEI Plate`);
}
