import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {imageFitScale,imageMaxScale,imageReferenceSize,referenceToWorld,sideDimensions,sidePixelSize} from '../.test-build/utils/printLayout.js';
import {makeModelProfile,drawModelSilhouette} from '../.test-build/utils/modelProjection.js';
import {sideProjection,surfaceDecal,basis} from '../.test-build/utils/surfaceDecal.js';

for (const side of [{width:1.65,height:.96},{width:1.65,height:1.65},{width:.8,height:1.65}]) {
  for(const aspectRatio of [.3,1,1.5,4])for(const rotation of [0,37,90]){
    const layer={aspectRatio,rotation,scale:1};
    const {width:w,height:h}=imageReferenceSize(aspectRatio), fw=referenceToWorld(w,side),fh=referenceToWorld(h,side);
    const c=Math.abs(Math.cos(rotation*Math.PI/180)),s=Math.abs(Math.sin(rotation*Math.PI/180));
    const fit=imageFitScale(layer,side,'fit'),cover=imageFitScale(layer,side,'cover');
    assert(fit*(fw*c+fh*s)<=side.width+1e-8);
    assert(fit*(fw*s+fh*c)<=side.height+1e-8);
    assert(cover*fw>=side.width*c+side.height*s-1e-8);
    assert(cover*fh>=side.width*s+side.height*c-1e-8);
    assert(imageMaxScale(layer,side)>=cover);
  }
}
console.log('PASS fit/cover preserves aspect ratio, rotation and permits oversizing');

globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const catalog=JSON.parse(fs.readFileSync('public/models/catalog.json','utf8'));
for(const a of catalog){
 const raw=fs.readFileSync('public/models/'+a.id+'.glb');
 const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'',resolve,reject));
 const profile=makeModelProfile(gltf.scene,a.rotationY??0,a.id);
 const meshes=[],box=new THREE.Box3(),align=new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(a.rotationY??0));
 gltf.scene.updateMatrixWorld(true);
 gltf.scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone().applyMatrix4(align.clone().multiply(o.matrixWorld));g.computeBoundingBox();box.union(g.boundingBox);if(!g.getAttribute('normal'))g.computeVertexNormals();const m=new THREE.Mesh(g,o.material);m.updateMatrixWorld(true);meshes.push(m)});
 const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),normScale=1.65/Math.max(size.x,size.y,size.z);
 const norm=new THREE.Matrix4().makeScale(normScale,normScale,normScale).multiply(new THREE.Matrix4().makeTranslation(-center.x,-center.y,-center.z));
 meshes.forEach(m=>m.geometry.applyMatrix4(norm));size.multiplyScalar(normScale);
 assert(profile.size.distanceTo(size)<1e-5,a.id+' profile matches viewer');
 for(const zone of ['front','back','sleeve_left','sleeve_right']){
  const side=sideDimensions(size,zone),pixels=sidePixelSize(side,1200),bounds=[Infinity,Infinity,-Infinity,-Infinity];let points=0;
  const record=(x,y)=>{assert(Number.isFinite(x)&&Number.isFinite(y));bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);points++};
  drawModelSilhouette({clearRect(){},beginPath(){},moveTo:record,lineTo:record,closePath(){},fill(){}},profile,zone,pixels.width,pixels.height);
  if(zone==='front'||zone==='back')assert(points>0,a.id+' silhouette');
  if(points)assert(bounds[0]>=-1e-2&&bounds[1]>=-1e-2&&bounds[2]<=pixels.width+1e-2&&bounds[3]<=pixels.height+1e-2,a.id+' silhouette inside canvas');
 }
 const side=sideDimensions(size,'front'),layer={aspectRatio:1.5,rotation:37,scale:1},scale=imageFitScale(layer,side,'cover');
 const ref=imageReferenceSize(layer.aspectRatio),width=referenceToWorld(ref.width,side,scale),height=referenceToWorld(ref.height,side,scale),hit=sideProjection('front',.5,.5,size);
 const verts=meshes.reduce((n,m)=>{const g=surfaceDecal(m,hit.point,hit.normal,width,hit.depth,height,layer.rotation);const count=g.getAttribute('position').count;
   for(let i=0;i<count;i++){const uv=g.getAttribute('uv');assert(uv.getX(i)>=-1e-4&&uv.getX(i)<=1.0001&&uv.getY(i)>=-1e-4&&uv.getY(i)<=1.0001)}
   g.dispose();return n+count},0);
 assert(verts>0,a.id+' cover visible');
 if(a.id==='patch_rectangle'){
   assert(side.width/side.height>1.6,'rectangle front is landscape');
   const h=sideProjection('front',.5,.5,size);const geo=surfaceDecal(meshes[0],h.point,h.normal,side.width,h.depth,side.height);
   const p=geo.getAttribute('position'),uv=geo.getAttribute('uv');
   for(let i=0;i<p.count;i++){assert(Math.abs(uv.getX(i)-(.5+p.getX(i)/side.width))<1e-5);assert(Math.abs(uv.getY(i)-(.5+p.getY(i)/side.height))<1e-5)}
 }
 console.log('PASS',a.id,'aspect', (side.width/side.height).toFixed(3),'cover vertices',verts);
}
