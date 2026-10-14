export type Point2 = [number, number];
export const plateToleranceMm = 0.001;
const cross = (a: Point2, b: Point2, p: Point2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const distance = (a: Point2, b: Point2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function onSegment(p: Point2, a: Point2, b: Point2) {
  const length = distance(a, b);
  if (!length) return distance(p, a) <= plateToleranceMm;
  const t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (length * length);
  const q: Point2 = [a[0] + Math.max(0, Math.min(1, t)) * (b[0] - a[0]), a[1] + Math.max(0, Math.min(1, t)) * (b[1] - a[1])];
  return distance(p, q) <= plateToleranceMm;
}
/** -1 outside, 0 boundary (within 0.001 mm), 1 inside. */
export function pointInPolygon(p: Point2, polygon: Point2[]) {
  let inside = false;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    if (onSegment(p, a, b)) return 0;
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside ? 1 : -1;
}
function segmentsTouch(a: Point2, b: Point2, c: Point2, d: Point2) {
  return onSegment(a,c,d) || onSegment(b,c,d) || onSegment(c,a,b) || onSegment(d,a,b)
    || (cross(a,b,c) * cross(a,b,d) < 0 && cross(c,d,a) * cross(c,d,b) < 0);
}
export function checkedPolygon(value: unknown): Point2[] {
  if (!Array.isArray(value) || value.length < 3 || value.length > 512
    || value.some(p => !Array.isArray(p) || p.length !== 2 || p.some(n => typeof n !== 'number' || !Number.isFinite(n) || Math.abs(n) > 10000))) throw new Error('Invalid plate polygon. Rescan or correct the Orca printer profile.');
  const points = value.map(p => [...p] as Point2);
  if (distance(points[0], points[points.length - 1]) < 1e-9) points.pop();
  const area = points.reduce((n,a,i) => { const b = points[(i+1)%points.length]; return n + a[0]*b[1] - b[0]*a[1]; },0);
  if (points.length < 3 || Math.abs(area) < 1e-8) throw new Error('The plate polygon has no usable area. Correct the Orca printer profile.');
  for (let i=0; i<points.length; i++) {
    const a=points[i],b=points[(i+1)%points.length];
    const previous=points[(i+points.length-1)%points.length];
    if(Math.abs(cross(previous,a,b))<1e-10 && (a[0]-previous[0])*(b[0]-a[0])+(a[1]-previous[1])*(b[1]-a[1])<0) throw new Error('The plate polygon doubles back along an edge. Correct the Orca printer profile.');
    if(distance(a,b)<1e-8) throw new Error('The plate polygon repeats a vertex. Correct the Orca printer profile.');
    for(let j=i+1;j<points.length;j++) {
      if(j===i+1 || (i===0 && j===points.length-1)) continue;
      if(segmentsTouch(a,b,points[j],points[(j+1)%points.length])) throw new Error('The plate polygon crosses itself. Correct the Orca printer profile.');
    }
  }
  return points;
}
export function platePolygons(volume: {minX:number;minY:number;width:number;depth:number;polygon?:number[][];exclusions?:number[][][];exclusionError?:string}) {
  if(volume.exclusionError) throw new Error(volume.exclusionError);
  // Controlled older rectangular export fixtures do not carry a polygon.
  const polygon=checkedPolygon(volume.polygon ?? [[volume.minX,volume.minY],[volume.minX+volume.width,volume.minY],[volume.minX+volume.width,volume.minY+volume.depth],[volume.minX,volume.minY+volume.depth]]);
  if(!Array.isArray(volume.exclusions ?? []) || (volume.exclusions?.length ?? 0)>32) throw new Error('Invalid plate exclusions. Rescan Orca.');
  return {polygon,exclusions:(volume.exclusions ?? []).map(checkedPolygon)};
}
export function polygonIsConvex(polygon:Point2[]) {
  let sign=0;
  for(let i=0;i<polygon.length;i++) { const turn=cross(polygon[i],polygon[(i+1)%polygon.length],polygon[(i+2)%polygon.length]); if(Math.abs(turn)<1e-9) continue; if(sign && Math.sign(turn)!==sign) return false; sign=Math.sign(turn); }
  return true;
}
function segmentInside(a:Point2,b:Point2,polygon:Point2[]) {
  const cuts=[0,1],dx=b[0]-a[0],dy=b[1]-a[1],length2=dx*dx+dy*dy;
  if(!length2) return pointInPolygon(a,polygon)>=0;
  for(let i=0;i<polygon.length;i++) {
    const c=polygon[i],d=polygon[(i+1)%polygon.length],ex=d[0]-c[0],ey=d[1]-c[1],den=dx*ey-dy*ex;
    if(Math.abs(den)>1e-12) { const t=((c[0]-a[0])*ey-(c[1]-a[1])*ex)/den,u=((c[0]-a[0])*dy-(c[1]-a[1])*dx)/den; if(t>=0 && t<=1 && u>=0 && u<=1) cuts.push(t); }
    else if(Math.abs(cross(a,b,c))<1e-10) for(const p of [c,d]) { const t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/length2; if(t>0 && t<1) cuts.push(t); }
  }
  cuts.sort((x,y)=>x-y);
  for(let i=1;i<cuts.length;i++) { const t=(cuts[i-1]+cuts[i])/2; if(pointInPolygon([a[0]+dx*t,a[1]+dy*t],polygon)<0) return false; }
  return true;
}
export function triangleInsidePlate(triangle:Point2[],polygon:Point2[],convex:boolean) {
  return triangle.every(p=>pointInPolygon(p,polygon)>=0) && (convex || triangle.every((a,i)=>segmentInside(a,triangle[(i+1)%3],polygon)));
}
export function triangleTouchesExclusion(triangle:Point2[],polygon:Point2[]) {
  const min=[0,1].map(axis=>Math.min(...triangle.map(p=>p[axis]))-plateToleranceMm),max=[0,1].map(axis=>Math.max(...triangle.map(p=>p[axis]))+plateToleranceMm);
  if([0,1].some(axis=>Math.min(...polygon.map(p=>p[axis]))>max[axis] || Math.max(...polygon.map(p=>p[axis]))<min[axis])) return false;
  if(triangle.some(p=>pointInPolygon(p,polygon)>=0)) return true;
  for(let i=0;i<3;i++) for(let j=0;j<polygon.length;j++) if(segmentsTouch(triangle[i],triangle[(i+1)%3],polygon[j],polygon[(j+1)%polygon.length])) return true;
  if(Math.abs(cross(triangle[0],triangle[1],triangle[2]))<1e-10) return false;
  return polygon.some(p=> { const signs=triangle.map((a,i)=>cross(a,triangle[(i+1)%3],p)); return signs.every(n=>n>=0) || signs.every(n=>n<=0); });
}
