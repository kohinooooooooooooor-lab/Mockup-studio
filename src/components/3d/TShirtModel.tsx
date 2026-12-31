import React,{useEffect,useMemo,useRef} from 'react';
import * as THREE from 'three';
import {useFrame} from '@react-three/fiber';
import {useGLTF,Decal} from '@react-three/drei';
import {useEditorStore} from '../../store/editorStore';
import {useSceneStore} from '../../store/sceneStore';
import {useModelStore} from '../../store/modelStore';
import {renderLayersToCanvas} from '../../utils/canvasRenderer';
import {DesignZone} from '../../types/shirt';

const zones:DesignZone[]=['front','back','sleeve_left','sleeve_right'];
export const TShirtModel:React.FC<{url:string}>=({url})=>{
 const {scene}=useGLTF(url);
 const group=useRef<THREE.Group>(null);
 const colors=useEditorStore(s=>s.colors), fabric=useEditorStore(s=>s.fabric),layers=useEditorStore(s=>s.layers);
 const {isTurntableActive,turntableSpeed,wireframe}=useSceneStore();
 const yaw=useModelStore(s=>s.yaw);
 const bundled=useModelStore(s=>Boolean(s.entries.find(e=>e.id===s.selected)?.bundled));
 const prepared=useMemo(()=>{
   scene.updateMatrixWorld(true);
   const box=new THREE.Box3().setFromObject(scene), center=box.getCenter(new THREE.Vector3()), size=box.getSize(new THREE.Vector3());
   const scale=1.65/Math.max(size.x,size.y,size.z,0.001);
   const norm=new THREE.Matrix4().makeScale(scale,scale,scale).multiply(new THREE.Matrix4().makeTranslation(-center.x,-center.y,-center.z));
   const meshes:{geometry:THREE.BufferGeometry;material:THREE.Material|THREE.Material[]}[]=[];
   scene.traverse(obj=>{
     if(!(obj instanceof THREE.Mesh)||!obj.geometry?.getAttribute('position'))return;
     const geometry=obj.geometry.clone().applyMatrix4(norm.clone().multiply(obj.matrixWorld));
     const material=Array.isArray(obj.material)?obj.material.map(m=>m.clone()):obj.material.clone();
     meshes.push({geometry,material});
   });
   return {meshes,size:size.multiplyScalar(scale)};
 },[scene]);
 useEffect(()=>()=>{prepared.meshes.forEach(({geometry,material})=>{geometry.dispose();(Array.isArray(material)?material:[material]).forEach(m=>m.dispose())})},[prepared]);
 useEffect(()=>{prepared.meshes.forEach(({material})=>(Array.isArray(material)?material:[material]).forEach(m=>{
   if(m instanceof THREE.MeshStandardMaterial||m instanceof THREE.MeshPhysicalMaterial){
     const hardware=bundled&&/metal|plastic|zipper_teeth|holes|blinn1SG/i.test(m.name);
     if(!hardware){if(bundled)m.map=null; m.color.set(colors.body);m.roughness=fabric.roughness;m.metalness=fabric.metalness;}
     m.wireframe=wireframe;m.needsUpdate=true;
   } else if(m instanceof THREE.MeshBasicMaterial){if(bundled)m.map=null;m.color.set(colors.body);m.wireframe=wireframe;m.needsUpdate=true}
 }))},[prepared,colors.body,fabric,wireframe,bundled]);
 const canvases=useMemo(()=>Object.fromEntries(zones.map(z=>{const c=document.createElement('canvas');c.width=c.height=1024;return [z,c]})) as Record<DesignZone,HTMLCanvasElement>,[]);
 const textures=useMemo(()=>Object.fromEntries(zones.map(z=>{const t=new THREE.CanvasTexture(canvases[z]);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return[z,t]})) as Record<DesignZone,THREE.CanvasTexture>,[canvases]);
 useEffect(()=>()=>Object.values(textures).forEach(t=>t.dispose()),[textures]);
 useEffect(()=>{let cancelled=false;zones.forEach(async z=>{const c=canvases[z];const ctx=c.getContext('2d');if(!ctx)return;await renderLayersToCanvas(ctx,layers.filter(l=>l.zone===z&&l.visible),1024,1024);if(!cancelled)textures[z].needsUpdate=true});return()=>{cancelled=true}},[layers,canvases,textures]);
 useFrame((_,dt)=>{if(group.current){if(isTurntableActive)group.current.rotation.y+=dt*turntableSpeed*0.8;else group.current.rotation.y=yaw}});
 const {x,y,z}=prepared.size;const side=Math.max(Math.min(x,y)*0.78,0.1);const depth=Math.max(z*0.6,0.02);
 const leftSide=Math.max(Math.min(z,y)*0.8,0.08);
 const placements:{zone:DesignZone;pos:[number,number,number];rot:[number,number,number];scale:[number,number,number]}[]=[
 {zone:'front',pos:[0,0,z*0.27],rot:[0,0,0],scale:[side,side,depth]},
 {zone:'back',pos:[0,0,-z*0.27],rot:[0,Math.PI,0],scale:[side,side,depth]},
 {zone:'sleeve_left',pos:[-x*0.3,0,0],rot:[0,-Math.PI/2,0],scale:[leftSide,leftSide,x*0.4]},
 {zone:'sleeve_right',pos:[x*0.3,0,0],rot:[0,Math.PI/2,0],scale:[leftSide,leftSide,x*0.4]},
 ];
 return <group ref={group} dispose={null}>{prepared.meshes.map((mesh,i)=><mesh key={i} geometry={mesh.geometry} material={mesh.material} castShadow receiveShadow>
 {placements.filter(p=>layers.some(l=>l.zone===p.zone&&l.visible)).map(p=><Decal key={p.zone} position={p.pos} rotation={p.rot} scale={p.scale} map={textures[p.zone]} />)}
 </mesh>)}</group>
};
