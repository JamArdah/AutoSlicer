import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Mesh, PlaneGeometry, SphereGeometry } from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { analyzeModel, maximumTopologyTriangles } from '../src/lib/modelAnalysis.ts';
import { analysisSnapshot } from '../src/lib/analysisSnapshot.ts';
import { importModelFile, disposeObject3D } from '../src/lib/modelImport.ts';
import { applyModelTransform } from '../src/lib/modelTransform.ts';
import { DOMParser } from '@xmldom/xmldom';
import { colorFixture } from './color-fixtures.mjs';

function input(...meshes) {
  return { meshes: meshes.map(mesh => {
    mesh.updateMatrixWorld(true);
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrixWorld);
    return { positions: Float64Array.from(geometry.getAttribute('position').array) };
  }), nozzleDiameters: [0.4] };
}
function box(x=20, y=10, z=5, height=z/2) { const mesh = new Mesh(new BoxGeometry(x,y,z)); mesh.position.z = height; return mesh; }
function close(actual, expected, tolerance=0.001) { assert.ok(Math.abs(actual - expected) < tolerance, `${actual} expected ${expected}`); }

test('closed indexed/nonindexed box has correct volume, area, contact, shell topology and sampled thickness without mutation', () => {
  const snapshot = input(box()); const original = snapshot.meshes[0].positions.slice();
  const r = analyzeModel(snapshot);
  close(r.volumeMm3,1000); close(r.surfaceAreaMm2,700); close(r.bedContactMm2,200);
  assert.equal(r.shellCount,1); assert.equal(r.boundaryEdges,0); assert.equal(r.nonManifoldEdges,0);
  assert.equal(r.inconsistentEdges,0); assert.equal(r.overhangAreaMm2,0); assert.equal(r.floatingShells,0);
  close(r.minimumSampledThicknessMm,5); assert.equal(r.thicknessSamples,12); assert.equal(r.thinSampleCount,0);
  assert.deepEqual(snapshot.meshes[0].positions, original); assert.equal(r.warnings.length,0);
});

test('STL analysis uses transformed millimeters and regenerates correct rotation/scale/contact/elevation measurements', async () => {
  let model = await importModelFile(new File([new STLExporter().parse(box())], 'analysis.stl'));
  const source = model.sourceBytes.slice(), geometry = model.object.children[0].children[0].children[0].geometry.getAttribute('position').array.slice();
  let r = analyzeModel(analysisSnapshot(model,[0.4])); close(r.volumeMm3,1000); close(r.bedContactMm2,200);
  model = applyModelTransform(model,{position:[700,30,0],rotation:[90,0,0],scale:[200,100,100]});
  r = analyzeModel(analysisSnapshot(model,[0.4])); close(r.volumeMm3,2000); close(r.bedContactMm2,200);
  assert.deepEqual(r.dimensionsMm.map(n=>Math.round(n)),[40,5,10]);
  model = applyModelTransform(model,{...model.transform,position:[700,30,2]});
  r = analyzeModel(analysisSnapshot(model,[0.4])); assert.equal(r.bedContactMm2,0); assert.equal(r.floatingShells,1);
  assert.ok(r.warnings.some(w=>w.code==='off-plate')); close(r.overhangAreaMm2,200);
  assert.deepEqual(model.sourceBytes,source); assert.deepEqual(model.object.children[0].children[0].children[0].geometry.getAttribute('position').array,geometry);
  disposeObject3D(model.object);
});

test('colored production 3MF analysis honors component units/transforms and leaves painting/source bytes untouched', async () => {
  globalThis.DOMParser=DOMParser;
  const bytes=await colorFixture({duplicateIds:true,unit:'inch'});
  const model=await importModelFile(new File([bytes],'colored-analysis.3mf'));
  const colors=JSON.stringify(model.colors), original=model.sourceBytes.slice();
  const r=analyzeModel(analysisSnapshot(model,[0.4,0.6]));
  assert.equal(r.shellCount,2); assert.equal(r.floatingShells,0);
  close(r.volumeMm3,2000*25.4**3,2); close(r.bedContactMm2,400*25.4**2,0.2);
  assert.equal(r.nozzleReferenceMm,0.6); assert.equal(r.overhangAreaMm2,0);
  assert.equal(JSON.stringify(model.colors),colors); assert.deepEqual(model.sourceBytes,original);
  disposeObject3D(model.object);
});

test('thin plate is actually sampled and reference follows selected nozzle size', () => {
  const snapshot = input(box(20,10,0.2));
  const r = analyzeModel(snapshot); close(r.minimumSampledThicknessMm,0.2); assert.equal(r.thinSampleCount,4);
  assert.ok(r.warnings.some(w=>w.code==='thin'));
  assert.equal(analyzeModel({...snapshot,nozzleDiameters:[0.1]}).thinSampleCount,0);
  assert.equal(analyzeModel({...snapshot,nozzleDiameters:[]}).nozzleReferenceMm,null);
});

test('disconnected shells inside one STL and floating parts are reported; multi-part shells stay distinct', () => {
  const first = input(box(5,5,5)), second = input(box(5,5,5,15));
  const combined = new Float64Array(first.meshes[0].positions.length + second.meshes[0].positions.length);
  combined.set(first.meshes[0].positions); combined.set(second.meshes[0].positions,first.meshes[0].positions.length);
  for (const meshes of [[{positions:combined}], [...first.meshes,...second.meshes]]) {
    const r = analyzeModel({meshes,nozzleDiameters:[0.4]});
    assert.equal(r.shellCount,2); assert.equal(r.floatingShells,1); assert.ok(r.warnings.some(w=>w.code==='shells'));
  }
});

test('open, nonmanifold and inconsistently wound geometry do not yield solid volume or reliable overhang/thickness verdicts', () => {
  const positions=input(box()).meshes[0].positions;
  const open=analyzeModel({meshes:[{positions:positions.slice(9)}],nozzleDiameters:[0.4]});
  assert.equal(open.boundaryEdges,3); assert.equal(open.volumeMm3,null); assert.equal(open.overhangAreaMm2,null); assert.equal(open.thicknessSamples,0);
  const duplicate=new Float64Array(positions.length+9); duplicate.set(positions); duplicate.set(positions.slice(0,9),positions.length);
  const bad=analyzeModel({meshes:[{positions:duplicate}],nozzleDiameters:[0.4]}); assert.equal(bad.nonManifoldEdges,3); assert.equal(bad.volumeMm3,null);
  const reversed=positions.slice(); reversed.set(positions.slice(6,9),3); reversed.set(positions.slice(3,6),6);
  const wind=analyzeModel({meshes:[{positions:reversed}],nozzleDiameters:[0.4]}); assert.equal(wind.inconsistentEdges,3); assert.equal(wind.volumeMm3,null);
});

test('entire reversed winding and mirrored geometry are normalized only in analysis', () => {
  const positions=input(box()).meshes[0].positions;
  for(let i=0;i<positions.length;i+=9) { const b=positions.slice(i+3,i+6); positions.copyWithin(i+3,i+6,i+9); positions.set(b,i+6); }
  const r=analyzeModel({meshes:[{positions}],nozzleDiameters:[0.4]}); close(r.volumeMm3,1000); assert.equal(r.overhangAreaMm2,0); close(r.minimumSampledThicknessMm,5);
});

test('near-plate sloped surfaces are not mistaken for planar adhesion and overhang screening excludes plate faces', () => {
  const mesh=box(); mesh.rotation.x=Math.PI/4; mesh.updateMatrixWorld(true);
  const snapshot=input(mesh); let min=Infinity; for(let i=2;i<snapshot.meshes[0].positions.length;i+=3) min=Math.min(min,snapshot.meshes[0].positions[i]);
  for(let i=2;i<snapshot.meshes[0].positions.length;i+=3) snapshot.meshes[0].positions[i]-=min;
  const r=analyzeModel(snapshot); assert.equal(r.bedContactMm2,0); assert.ok(r.warnings.some(w=>w.code==='contact')); assert.ok(r.overhangAreaMm2>0);
});

test('curved sphere gives bounded approximate volume, poor contact and sampled overhang; mixed shell winding is explicitly ambiguous', () => {
  const sphere=new Mesh(new SphereGeometry(10,32,24)); sphere.rotation.x=Math.PI/2; sphere.position.z=10;
  const r=analyzeModel(input(sphere)); close(r.volumeMm3,4/3*Math.PI*1000,80);
  assert.ok(r.overhangAreaMm2>0); assert.ok(r.warnings.some(w=>w.code==='contact'));
  assert.ok(r.thicknessSamples>0 && r.thicknessSamples<=256);
  const outer=input(box(20,20,20)), inner=input(box(10,10,10,10)); const p=inner.meshes[0].positions;
  for(let i=0;i<p.length;i+=9) { const b=p.slice(i+3,i+6); p.copyWithin(i+3,i+6,i+9); p.set(b,i+6); }
  const positions=new Float64Array(outer.meshes[0].positions.length+p.length); positions.set(outer.meshes[0].positions); positions.set(p,outer.meshes[0].positions.length);
  const ambiguous=analyzeModel({meshes:[{positions}],nozzleDiameters:[0.4]});
  assert.equal(ambiguous.volumeMm3,null); assert.equal(ambiguous.overhangAreaMm2,null);
  assert.ok(ambiguous.limitations.some(text=>text.includes('Mixed shell winding')));
});

test('degenerate faces, planar surfaces, invalid inputs and heavy meshes produce explicit limited coverage', () => {
  const flat=analyzeModel(input(new Mesh(new PlaneGeometry(10,10)))); assert.equal(flat.volumeMm3,null); assert.equal(flat.overhangAreaMm2,null);
  const broken=input(box()); const p=new Float64Array(broken.meshes[0].positions.length+9); p.set(broken.meshes[0].positions);
  assert.equal(analyzeModel({...broken,meshes:[{positions:p}]}).degenerateTriangles,1);
  assert.throws(()=>analyzeModel({meshes:[],nozzleDiameters:[]}),/Invalid/);
  assert.throws(()=>analyzeModel({meshes:[{positions:new Float64Array([NaN,0,0,0,0,0,0,0,0])}],nozzleDiameters:[]}),/Invalid/);
  const heavy=new Float64Array((maximumTopologyTriangles+1)*9);
  for(let i=0;i<heavy.length;i+=9) heavy.set([0,0,0,1,0,0,0,1,0],i);
  const r=analyzeModel({meshes:[{positions:heavy}],nozzleDiameters:[0.4]}); assert.equal(r.shellCount,null); assert.equal(r.overhangAreaMm2,null); assert.equal(r.thicknessSamples,0);
  assert.ok(r.limitations.some(text=>text.includes('Limited analysis available')));
});
