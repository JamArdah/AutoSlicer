import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Mesh, Group } from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { importModelFile, defaultModelTransform } from '../src/lib/modelImport.ts';
import { applyModelTransform } from '../src/lib/modelTransform.ts';
import { placementIssue } from '../src/lib/modelLimits.ts';
import { checkedPolygon, pointInPolygon, triangleInsidePlate, triangleTouchesExclusion } from '../src/lib/plateGeometry.ts';
import { recordTransform, stepTransform } from '../src/lib/transformHistory.ts';
import { projectEntries } from '../src/lib/projectExport.ts';
import { colorSetup } from './color-fixtures.mjs';
import { defaultProjectInputs, encodeProject, decodeProject } from '../src/lib/projectFile.ts';

const plate = {minX:0,minY:0,width:100,depth:100,height:100,polygon:[[0,0],[100,0],[100,100],[0,100]]};
const model = async mesh => { mesh.updateMatrixWorld(true); return importModelFile(new File([new STLExporter().parse(mesh)],'fit.stl')); };
test('plate polygons reject invalid shapes and accept winding/closure/boundaries with stated tolerance',()=>{
  assert.deepEqual(checkedPolygon([...plate.polygon,[0,0]]),plate.polygon);
  assert.equal(pointInPolygon([0,50],plate.polygon),0); assert.equal(pointInPolygon([-.0005,50],plate.polygon),0);
  assert.equal(pointInPolygon([-.002,50],plate.polygon),-1); assert.equal(pointInPolygon([50,50],plate.polygon.toReversed()),1);
  for(const value of [[[0,0],[2,2],[0,2],[2,0]],[[0,0],[1,0],[2,0]],[[0,0],[1,0],[NaN,1]],[[0,0],[1,0],[1,0],[0,1]]]) assert.throws(()=>checkedPolygon(value),/polygon/);
  assert.throws(()=>checkedPolygon([[0,0],[100,0],[50,0],[100,100],[0,100]]),/doubles back|crosses itself/);
});
test('concave plate crossing is rejected even with all projected vertices inside; boundary segments are allowed',()=>{
  const notch=[[0,0],[100,0],[100,100],[60,100],[60,40],[40,40],[40,100],[0,100]];
  const triangle=[[20,80],[80,80],[50,20]];
  assert.ok(triangle.every(p=>pointInPolygon(p,notch)>=0)); assert.equal(triangleInsidePlate(triangle,notch,false),false);
  assert.equal(triangleInsidePlate([[0,0],[100,0],[0,20]],notch,false),true);
});
test('exclusions detect containment, crossed edges and touching, without false positives for line projections',()=>{
  const exclusion=[[40,40],[60,40],[60,60],[40,60]];
  assert.equal(triangleTouchesExclusion([[0,0],[100,0],[50,100]],exclusion),true);
  assert.equal(triangleTouchesExclusion([[0,50],[100,50],[100,50]],exclusion),true);
  assert.equal(triangleTouchesExclusion([[60,60],[70,60],[60,70]],exclusion),true);
  assert.equal(triangleTouchesExclusion([[0,0],[10,0],[20,0]],exclusion),false);
  assert.equal(triangleTouchesExclusion([[61,61],[70,61],[61,70]],exclusion),false);
});
test('actual mesh triangles, not bounding rectangles, govern exclusions; transformed circle-fit and export share the gate',async()=>{
  let m=await model(new Mesh(new BoxGeometry(10,10,5)));
  assert.equal(placementIssue(m,plate),'');
  const circle={...plate,polygon:Array.from({length:64},(_,i)=>[50+50*Math.cos(i*Math.PI/32),50+50*Math.sin(i*Math.PI/32)])};
  m=applyModelTransform(m,{...m.transform,position:[44,44,0]}); assert.match(placementIssue(m,circle),/outline/);
  m=applyModelTransform(m,{...m.transform,position:[0,0,0]});
  const excluded={...plate,exclusions:[[[48,48],[52,48],[52,52],[48,52]]]}; assert.match(placementIssue(m,excluded),/exclusion/);
  const setup=colorSetup(); setup.volume=excluded; assert.throws(()=>projectEntries(m,setup),/exclusion/);
  const group=new Group(); const left=new Mesh(new BoxGeometry(10,10,5)),right=left.clone(); left.position.x=-20;right.position.x=20;group.add(left,right);
  const separated=await model(group); assert.equal(placementIssue(separated,excluded),'','empty gap may overlap exclusion without geometry doing so');
  assert.match(placementIssue(separated,{...plate,exclusionError:'Invalid exclusion'}),/Invalid exclusion/);
});
test('bounded undo/redo isolates snapshots, clears redo after edits and preserves portable orientation permission',async()=>{
  const initial=defaultModelTransform(), moved={...initial,position:[1,2,0]}; let history=recordTransform({past:[],future:[]},initial,moved);
  initial.position[0]=10; assert.equal(history.past[0].position[0],0);
  const undo=stepTransform(history,moved,false); assert.equal(undo.transform.position[0],0);
  const redo=stepTransform(undo.history,undo.transform,true); assert.deepEqual(redo.transform,moved);
  assert.equal(stepTransform({past:[],future:[]},moved,false),null);
  assert.equal(recordTransform(undo.history,undo.transform,{...moved,position:[4,0,0]}).future.length,0);
  for(let i=0;i<70;i++) history=recordTransform(history,{...moved,position:[i,0,0]},{...moved,position:[i+1,0,0]}); assert.equal(history.past.length,50);
  const m=await model(new Mesh(new BoxGeometry(10,10,5))), inputs={...defaultProjectInputs(),orientationPreference:'allow'};
  const saved=await encodeProject(m,{inputs,setup:{selection:{machine:'',filament:'',process:'',bed:''},names:{machine:'',filament:'',process:''}},overrides:[],review:null});
  assert.equal((await decodeProject(saved)).manifest.inputs.orientationPreference,'allow');
  delete inputs.orientationPreference; const legacy=await encodeProject(m,{inputs,setup:{selection:{machine:'',filament:'',process:'',bed:''},names:{machine:'',filament:'',process:''}},overrides:[],review:null}); assert.equal((await decodeProject(legacy)).manifest.inputs.orientationPreference,undefined);
});
