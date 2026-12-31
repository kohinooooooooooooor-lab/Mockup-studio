import React,{useEffect,useMemo,useRef} from 'react';
import * as THREE from 'three';
import {ThreeEvent,useFrame} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {useEditorStore} from '../../store/editorStore';
import {useSceneStore} from '../../store/sceneStore';
import {useModelStore} from '../../store/modelStore';
import {renderLayersToCanvas,measureTextLayer,preloadImage} from '../../utils/canvasRenderer';
import {imageReferenceSize,referenceToWorld,sideDimensions,sidePixelSize,REFERENCE_WIDTH} from '../../utils/printLayout';
import {DesignLayer} from '../../types/editor';
import {sideProjection,surfaceDecal,zoneCoordinates,zoneOf,reverseProjectionMesh} from '../../utils/surfaceDecal';

const noRaycast=()=>{};
const Print:React.FC<{layer:DesignLayer;meshes:THREE.Mesh[];size:THREE.Vector3;modelId:string;order:number}> = ({layer,meshes,size,modelId,order}) => {
  const texture=useMemo(()=>{
    const c=document.createElement('canvas');c.width=c.height=1;
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
  },[]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  const {surface,x,y,zone,scale,rotation,...content}=layer;
  const textureKey=JSON.stringify(content);
  const reference=useMemo(()=>{
    if(layer.type==='image')return imageReferenceSize(layer.aspectRatio);
    if(layer.type==='text'){const m=measureTextLayer(layer);const pad=2*Math.max(8,layer.strokeWidth??0,layer.shadowBlur??0);const edge=Math.max(m.width,m.height)+pad;return {width:edge,height:edge}}
    const edge=layer.type==='shape'?250+2*Math.max(4,layer.strokeWidth):270;
    return {width:edge,height:edge};
  },[textureKey]);
  useEffect(()=>{
    let cancelled=false;
    const c=texture.image as HTMLCanvasElement;
    if(layer.type==='image'){
      // The image itself fills a rectangular texture, with no wasted square
      // canvas margins, so extreme aspect ratios and big prints aren't cropped.
      preloadImage(layer.src).then(img=>{
        if(cancelled)return;
        const pixels=sidePixelSize(reference,3072);
        c.width=pixels.width;c.height=pixels.height;
        const ctx=c.getContext('2d');if(!ctx)return;
        ctx.translate(layer.flipX?c.width:0,layer.flipY?c.height:0);
        ctx.scale(layer.flipX?-1:1,layer.flipY?-1:1);
        ctx.drawImage(img,0,0,c.width,c.height);texture.needsUpdate=true;
      }).catch(()=>{});
    }else{
      c.width=c.height=2048;
      const ctx=c.getContext('2d');
      if(ctx)renderLayersToCanvas(ctx,[{...layer,x:.5,y:.5,scale:REFERENCE_WIDTH/reference.width,rotation:0,opacity:1} as DesignLayer],c.width,c.height).then(()=>{if(!cancelled)texture.needsUpdate=true});
    }
    return()=>{cancelled=true};
  },[texture,textureKey,reference]);
  const geometries=useMemo(()=>{
    const side=sideDimensions(size,zone);
    const width=Math.max(.0001,referenceToWorld(reference.width,side,scale));
    const height=Math.max(.0001,referenceToWorld(reference.height,side,scale));
    const anchored=surface?.modelId===modelId;
    // 2D placement is an orthographic side projector, so its position and
    // dimensions exactly match the side canvas, even over an open garment.
    // A direct 3D drag remains a local tangent projection.
    const hit=anchored
      ? {point:new THREE.Vector3(...surface!.point),normal:new THREE.Vector3(...surface!.normal).normalize(),depth:Math.min(.35,Math.max(.035,Math.max(width,height)*.48))}
      : sideProjection(zone,x,y,size);
    return meshes.map(m=>surfaceDecal(m,hit.point,hit.normal,width,hit.depth,height,rotation)).filter(g=>{if(g.getAttribute('position').count)return true;g.dispose();return false});
  },[meshes,size,modelId,zone,x,y,scale,rotation,surface,reference]);
  useEffect(()=>()=>geometries.forEach(g=>g.dispose()),[geometries]);
  return <>{geometries.map((g,i)=><mesh key={i} geometry={g} renderOrder={10+order} raycast={noRaycast}>
    <meshBasicMaterial map={texture} opacity={layer.opacity} transparent alphaTest={.015} depthWrite={false} depthTest side={THREE.FrontSide} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4} toneMapped={false}/>
  </mesh>)}</>;
};

export const TShirtModel:React.FC<{url:string}>=({url})=>{
  const {scene}=useGLTF(url);
  const group=useRef<THREE.Group>(null);
  const drag=useRef<{id:string;pointerId:number;last:number}|null>(null);
  const colors=useEditorStore(s=>s.colors), fabric=useEditorStore(s=>s.fabric), layers=useEditorStore(s=>s.layers);
  const {isTurntableActive,turntableSpeed,wireframe,placementMode}=useSceneStore();
  const yaw=useModelStore(s=>s.yaw), modelId=useModelStore(s=>s.selected);
  const entry=useModelStore(s=>s.entries.find(e=>e.id===s.selected));
  const bundled=Boolean(entry?.bundled), rotationY=entry?.rotationY??0, singleSheet=Boolean(entry?.singleSheet);
  const prepared=useMemo(()=>{
    scene.updateMatrixWorld(true);
    const align=new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(rotationY));
    const box=new THREE.Box3(),meshes:THREE.Mesh[]=[];
    scene.traverse(obj=>{
      if(!(obj instanceof THREE.Mesh)||!obj.geometry?.getAttribute('position'))return;
      const geometry=obj.geometry.clone().applyMatrix4(align.clone().multiply(obj.matrixWorld));
      geometry.computeBoundingBox();if(geometry.boundingBox)box.union(geometry.boundingBox);
      if(!geometry.getAttribute('normal'))geometry.computeVertexNormals();
      const material=Array.isArray(obj.material)?obj.material.map(m=>m.clone()):obj.material.clone();
      const mesh=new THREE.Mesh(geometry,material);
      mesh.updateMatrixWorld(true);meshes.push(mesh);
    });
    const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3());
    const scale=1.65/Math.max(size.x,size.y,size.z,.001);
    const norm=new THREE.Matrix4().makeScale(scale,scale,scale).multiply(new THREE.Matrix4().makeTranslation(-center.x,-center.y,-center.z));
    meshes.forEach(m=>m.geometry.applyMatrix4(norm));
    // A true single-sheet cloth has just one oriented triangle layer. Make a
    // reversed projection-only copy so back-side prints are independent.
    const reverseMeshes=singleSheet?meshes.map(reverseProjectionMesh):[];
    return {meshes,reverseMeshes,projectionMeshes:[...meshes,...reverseMeshes],size:size.multiplyScalar(scale)};
  },[scene,rotationY,singleSheet]);
  useEffect(()=>()=>prepared.reverseMeshes.forEach(m=>m.geometry.dispose()),[prepared]);
  useEffect(()=>()=>prepared.meshes.forEach(({geometry,material})=>{geometry.dispose();(Array.isArray(material)?material:[material]).forEach(m=>m.dispose())}),[prepared]);
  useEffect(()=>{prepared.meshes.forEach(({material})=>(Array.isArray(material)?material:[material]).forEach(m=>{
    if(m instanceof THREE.MeshStandardMaterial||m instanceof THREE.MeshPhysicalMaterial){
      const hardware=bundled&&/metal|plastic|zipper_teeth|holes|blinn1SG/i.test(m.name);
      if(!hardware){
        if(bundled){m.map=null;m.normalMap=null;m.bumpMap=null;m.aoMap=null;m.alphaMap=null;}
        m.color.set(colors.body);m.roughness=fabric.roughness;m.metalness=fabric.metalness;
      }
      if(m instanceof THREE.MeshPhysicalMaterial){m.transmission=0;m.thickness=0;}
      m.wireframe=wireframe;
    }else if(m instanceof THREE.MeshBasicMaterial){if(bundled){m.map=null;m.alphaMap=null;}m.color.set(colors.body);m.wireframe=wireframe;}
    m.opacity=1;m.transparent=false;m.alphaTest=0;m.depthWrite=true;m.depthTest=true;m.needsUpdate=true;
  }))},[prepared,colors.body,fabric,wireframe,bundled]);
  useEffect(()=>{if(!placementMode)drag.current=null},[placementMode]);
  useFrame((_,dt)=>{if(group.current){if(isTurntableActive)group.current.rotation.y+=dt*turntableSpeed*.8;else group.current.rotation.y=yaw}});
  const locate=(e:ThreeEvent<PointerEvent>,id:string)=>{
    if(!group.current)return;
    const ray=new THREE.Raycaster();ray.ray.copy(e.ray);
    // Raycast in normalized local space, independent of orbit and model yaw.
    const inv=group.current.matrixWorld.clone().invert();
    ray.ray.applyMatrix4(inv);
    const hit=ray.intersectObjects(prepared.meshes,false)[0];
    if(!hit?.face)return;
    const normal=hit.face.normal.clone().normalize();
    if(normal.dot(ray.ray.direction)>0)normal.negate();
    const zone=zoneOf(normal),xy=zoneCoordinates(hit.point,zone,prepared.size);
    useEditorStore.getState().updateLayer(id,{...xy,zone,surface:{modelId,point:hit.point.toArray(),normal:normal.toArray()}});
    // Keep the selected layer active when it crosses sides.
    useEditorStore.setState({activeZone:zone,selectedLayerId:id});
  };
  const onDown=(e:ThreeEvent<PointerEvent>)=>{
    if(!placementMode)return;
    const state=useEditorStore.getState(), layer=state.layers.find(l=>l.id===state.selectedLayerId&&l.visible&&!l.locked);
    if(!layer)return;
    e.stopPropagation();state.beginLayerMove();drag.current={id:layer.id,pointerId:e.pointerId,last:0};
    (e.target as Element).setPointerCapture?.(e.pointerId);locate(e,layer.id);
  };
  const onMove=(e:ThreeEvent<PointerEvent>)=>{
    if(!placementMode||!drag.current||drag.current.pointerId!==e.pointerId)return;
    e.stopPropagation();const now=performance.now();if(now-drag.current.last<80)return;
    drag.current.last=now;locate(e,drag.current.id);
  };
  const onUp=(e:ThreeEvent<PointerEvent>)=>{
    if(!drag.current||drag.current.pointerId!==e.pointerId)return;
    e.stopPropagation();locate(e,drag.current.id);drag.current=null;
    (e.target as Element).releasePointerCapture?.(e.pointerId);
  };
  return <group ref={group} dispose={null}>
    {prepared.meshes.map((m,i)=><mesh key={i} geometry={m.geometry} material={m.material} castShadow receiveShadow onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={()=>{drag.current=null}}/>)}
    {layers.filter(l=>l.visible).map((layer,order)=><Print key={layer.id} layer={layer} meshes={prepared.projectionMeshes} size={prepared.size} modelId={modelId} order={order}/>)}
  </group>;
};
