import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {surfaceDecal,findZoneSurface,reverseProjectionMesh} from '../.test-build/utils/surfaceDecal.js';
// Node verifies actual GLB geometry, not WebGL/iPad rendering. Images are stubs.
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const catalog=JSON.parse(fs.readFileSync('public/models/catalog.json','utf8'));
for(const a of catalog){
 const raw=fs.readFileSync('public/models/'+a.id+'.glb');
 assert.equal(raw.length,a.bytes);
 assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),a.sha256);
 const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'',resolve,reject));
 gltf.scene.updateMatrixWorld(true);
 const box=new THREE.Box3(), meshes=[];
 const align=new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(a.rotationY??0));
 gltf.scene.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.clone().applyMatrix4(align.clone().multiply(o.matrixWorld));geo.computeBoundingBox();box.union(geo.boundingBox);if(!geo.getAttribute('normal'))geo.computeVertexNormals();const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({side:o.material.side}));m.updateMatrixWorld(true);meshes.push(m)});
 const size=box.getSize(new THREE.Vector3()), center=box.getCenter(new THREE.Vector3()), scale=1.65/Math.max(size.x,size.y,size.z);
 assert(Number.isFinite(scale)&&scale>0);
 const norm=new THREE.Matrix4().makeScale(scale,scale,scale).multiply(new THREE.Matrix4().makeTranslation(-center.x,-center.y,-center.z));
 meshes.forEach(m=>m.geometry.applyMatrix4(norm));size.multiplyScalar(scale);
 const triangles=meshes.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0);
 if(['tshirt','hoodie'].includes(a.id)){assert(triangles<65000);assert(raw.length<2000000)}
 if(a.id.startsWith('patch'))assert(size.z<Math.min(size.x,size.y)*.12);
 const projection=a.singleSheet?[...meshes,...meshes.map(reverseProjectionMesh)]:meshes;
 const results=[];
 for(const zone of ['front','back']){
  const hit=findZoneSurface(projection,zone,.5,.5,size);
  assert(hit,a.id+' '+zone+' surface');
  const count=projection.reduce((n,m)=>{const g=surfaceDecal(m,hit.point,hit.normal,Math.min(size.x,size.y)*.5,.2);let c=g.getAttribute('position').count;g.dispose();return n+c},0);
  assert(count>0,a.id+' '+zone+' print');
  results.push(count);
 }
 console.log('PASS',a.id,triangles+' triangles',raw.length+' bytes', 'front/back vertices',results.join('/'));
}
