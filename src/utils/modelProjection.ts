import * as THREE from 'three';
import type { DesignZone } from '../types/shirt';
import { sideDimensions, sidePixelSize } from './printLayout.js';

interface ProjectedMesh { positions:Float32Array; indices?:ArrayLike<number> }
export interface ModelProfile { url:string; size:THREE.Vector3; meshes:ProjectedMesh[] }

/** Read actual authored mesh geometry; no WebGL or model generation needed. */
export function makeModelProfile(scene:THREE.Object3D,rotationY:number,url:string):ModelProfile {
  scene.updateMatrixWorld(true);
  const align=new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(rotationY));
  const box=new THREE.Box3(), point=new THREE.Vector3(), meshes:ProjectedMesh[]=[];
  scene.traverse(obj=>{
    if(!(obj instanceof THREE.Mesh))return;
    const attr=obj.geometry?.getAttribute('position');if(!attr)return;
    const matrix=align.clone().multiply(obj.matrixWorld),positions=new Float32Array(attr.count*3);
    for(let i=0;i<attr.count;i++){
      point.fromBufferAttribute(attr,i).applyMatrix4(matrix);
      positions[i*3]=point.x;positions[i*3+1]=point.y;positions[i*3+2]=point.z;box.expandByPoint(point);
    }
    meshes.push({positions,indices:obj.geometry.index?.array});
  });
  const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
  const scale=1.65/Math.max(size.x,size.y,size.z,.001);
  for(const {positions:p} of meshes)for(let i=0;i<p.length;i+=3){
    p[i]=(p[i]-center.x)*scale;p[i+1]=(p[i+1]-center.y)*scale;p[i+2]=(p[i+2]-center.z)*scale;
  }
  return {url,size:size.multiplyScalar(scale),meshes};
}

/** Project real triangles onto a side; combine same-winding triangles into a
 * silhouette, including garment cutouts and actual rounded patch edges. */
export function drawModelSilhouette(ctx:CanvasRenderingContext2D,profile:ModelProfile,zone:DesignZone,width:number,height:number) {
  const dim=sideDimensions(profile.size,zone);
  const axis=zone==='front'||zone==='back'?0:2;
  const sign=zone==='front'||zone==='sleeve_left'?1:-1;
  ctx.clearRect(0,0,width,height);ctx.fillStyle='#fff';
  for(const {positions:p,indices} of profile.meshes){
    const count=indices?.length??p.length/3;
    for(let i=0;i<count;i+=3072){
      ctx.beginPath();
      for(let j=i;j<Math.min(count,i+3072);j+=3){
        const a=(indices?indices[j]:j)*3,b=(indices?indices[j+1]:j+1)*3,c=(indices?indices[j+2]:j+2)*3;
        const ax=(.5+sign*p[a+axis]/dim.width)*width,ay=(.5-p[a+1]/dim.height)*height;
        const bx=(.5+sign*p[b+axis]/dim.width)*width,by=(.5-p[b+1]/dim.height)*height;
        const cx=(.5+sign*p[c+axis]/dim.width)*width,cy=(.5-p[c+1]/dim.height)*height;
        const cross=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
        if(Math.abs(cross)<1e-8)continue;
        ctx.moveTo(ax,ay);
        if(cross>0){ctx.lineTo(bx,by);ctx.lineTo(cx,cy)}else{ctx.lineTo(cx,cy);ctx.lineTo(bx,by)}
        ctx.closePath();
      }
      ctx.fill();
    }
  }
}
export function createSideMask(profile:ModelProfile,zone:DesignZone,longEdge=1200) {
  const dim=sidePixelSize(sideDimensions(profile.size,zone),longEdge);
  const canvas=document.createElement('canvas');canvas.width=dim.width;canvas.height=dim.height;
  const ctx=canvas.getContext('2d');if(ctx)drawModelSilhouette(ctx,profile,zone,dim.width,dim.height);
  return canvas;
}
