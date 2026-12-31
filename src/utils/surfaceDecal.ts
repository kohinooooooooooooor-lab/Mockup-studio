import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import type { DesignZone } from '../types/shirt';
import {sideDimensions} from './printLayout.js';

export function zoneDirection(zone: DesignZone): THREE.Vector3 {
  return new THREE.Vector3(zone === 'sleeve_left' ? -1 : zone === 'sleeve_right' ? 1 : 0, 0, zone === 'front' ? 1 : zone === 'back' ? -1 : 0);
}
export function zoneOf(normal: THREE.Vector3): DesignZone {
  return Math.abs(normal.x) > Math.abs(normal.z)
    ? (normal.x < 0 ? 'sleeve_left' : 'sleeve_right')
    : (normal.z < 0 ? 'back' : 'front');
}
export function basis(normal: THREE.Vector3) {
  const up = Math.abs(normal.y) > .95 ? new THREE.Vector3(0,0,normal.y > 0 ? -1 : 1) : new THREE.Vector3(0,1,0);
  const right = up.clone().cross(normal).normalize();
  up.copy(normal).cross(right).normalize();
  return { right, up, orientation: new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, normal)) };
}
export function zoneWidth(zone: DesignZone, size: THREE.Vector3) {
  return sideDimensions(size,zone).width;
}
export function zoneCoordinates(point: THREE.Vector3, zone: DesignZone, size: THREE.Vector3) {
  const {right}=basis(zoneDirection(zone));
  return {x: THREE.MathUtils.clamp(.5+point.dot(right)/zoneWidth(zone,size),0,1), y: THREE.MathUtils.clamp(.5-point.y/Math.max(size.y,.001),0,1)};
}
export function sideProjection(zone:DesignZone,x:number,y:number,size:THREE.Vector3) {
  const normal=zoneDirection(zone),{right}=basis(normal),dim=sideDimensions(size,zone);
  return {
    point:right.multiplyScalar((x-.5)*dim.width).add(new THREE.Vector3(0,(.5-y)*dim.height,0)),
    normal,
    depth:Math.max(.035,Math.abs(normal.x)*size.x+Math.abs(normal.z)*size.z+.02)
  };
}
export function findZoneSurface(meshes: THREE.Mesh[], zone: DesignZone, x: number, y: number, size: THREE.Vector3) {
  const normal=zoneDirection(zone), {right}=basis(normal);
  const ray=new THREE.Raycaster(undefined,normal.clone().negate());
  const cast=(u:number,v:number)=>{
    if(u<0||u>1||v<0||v>1)return null;
    ray.ray.origin.copy(right).multiplyScalar((u-.5)*zoneWidth(zone,size)).add(new THREE.Vector3(0,(.5-v)*size.y,0)).addScaledVector(normal,3);
    const hit=ray.intersectObjects(meshes,false).find(h=>h.face && h.face.normal.dot(normal)>.05);
    return hit?{point:hit.point,normal}:null;
  };
  const exact=cast(x,y);if(exact)return exact;
  // Some reference garments are open or have a hole at their template center.
  // Search nearby points only for initial 2D placement; direct surface drag is exact.
  for(const d of [.04,.08,.14,.22,.32,.45]){
    for(const [dx,dy] of [[d,0],[-d,0],[0,d],[0,-d],[d,d],[-d,d],[d,-d],[-d,-d]]){
      const hit=cast(x+dx,y+dy);if(hit)return hit;
    }
  }
  return null;
}

/** Clip to the near, outward-facing surface only. A front projector must never
 * paint a rear triangle, even when the model is a thin double-sided shell. */
export function surfaceDecal(mesh: THREE.Mesh, point: THREE.Vector3, normal: THREE.Vector3, width: number, depth: number, height=width, rotation=0): THREE.BufferGeometry {
  const {orientation}=basis(normal);
  // Canvas rotation is clockwise in its downwards Y coordinate; the projector's Y is up.
  const oriented=new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeRotationFromEuler(orientation).multiply(new THREE.Matrix4().makeRotationZ(-THREE.MathUtils.degToRad(rotation))));
  const raw=new DecalGeometry(mesh,point,oriented,new THREE.Vector3(width,height,depth));
  const p=raw.getAttribute('position'), n=raw.getAttribute('normal'), uv=raw.getAttribute('uv');
  const outP:number[]=[], outN:number[]=[], outUV:number[]=[];
  const a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3(), face=new THREE.Vector3();
  for(let i=0;i<p.count;i+=3){
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
    face.subVectors(b,a).cross(c.sub(a)).normalize();
    if(face.dot(normal)<=.12) continue;
    for(let j=i;j<i+3;j++){outP.push(p.getX(j),p.getY(j),p.getZ(j));outN.push(n.getX(j),n.getY(j),n.getZ(j));outUV.push(uv.getX(j),uv.getY(j));}
  }
  raw.dispose();
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(outP,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(outN,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(outUV,2));
  return geometry;
}

/** Reverse a single sheet for projection onto its other side without changing
 * the visible source model or generating any new garment shape. */
export function reverseProjectionMesh(mesh: THREE.Mesh): THREE.Mesh {
  const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
  for(const key of Object.keys(g.attributes)){
    const attr=g.getAttribute(key);
    if(attr instanceof THREE.BufferAttribute){
      for(let i=0;i<attr.count;i+=3)for(let k=0;k<attr.itemSize;k++){
        const a=(i+1)*attr.itemSize+k,b=(i+2)*attr.itemSize+k,t=attr.array[a];attr.array[a]=attr.array[b];attr.array[b]=t;
      }
      if(key==='normal')for(let i=0;i<attr.array.length;i++)attr.array[i]*=-1;
    }
  }
  const reversed=new THREE.Mesh(g,mesh.material);reversed.updateMatrixWorld(true);return reversed;
}
