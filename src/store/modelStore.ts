import { create } from 'zustand';
import type { ModelProfile } from '../utils/modelProjection';

export interface ModelEntry { id: string; name: string; source?: string; author?: string; license?: string; licenseUrl?: string; bundled?: boolean; url?: string; rotationY?: number; singleSheet?: boolean; }
export const templates: ModelEntry[] = [
  {id:'tshirt',name:'Short-sleeve T-shirt'},
  {id:'oversize',name:'Oversize T-shirt'},
  {id:'hoodie',name:'Basic hoodie (hood up)',source:'https://sketchfab.com/3d-models/hoodie-97611a53e3b846f69e0655b210f72b2f'},
  {id:'sweatshirt',name:'Sweatshirt',source:'https://sketchfab.com/3d-models/sweater-pack-50fc69ff7a9a4f91ad721b44e898772d'},
  {id:'bomber',name:'Bomber jacket',source:'https://sketchfab.com/3d-models/bomber-jacket-5817f81376c3490d941bb1b604881d26'},
  {id:'cap',name:'Baseball cap',source:'https://sketchfab.com/3d-models/baseball-cap-1c1d34d73fd94e6b9e8f82b1eb7194a0'},
  {id:'flag',name:'Flag / cloth banner'},
  {id:'patch_round',name:'Round patch (blank)'},
  {id:'patch_rectangle',name:'Rectangular patch (blank)'},
];
interface StoredModel {id:string; name:string; blob:Blob}
const openDB = () => new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open('mockup-studio-models',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('models',{keyPath:'id'});
  req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
});
async function getModels():Promise<StoredModel[]> {
  const db=await openDB();
  return new Promise((resolve,reject)=>{const tx=db.transaction('models','readonly');const r=tx.objectStore('models').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);tx.oncomplete=()=>db.close();});
}
async function putModel(model:StoredModel) {
  const db=await openDB();
  return new Promise<void>((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').put(model);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)};tx.onabort=()=>reject(tx.error);});
}
interface ModelState {
  entries: ModelEntry[]; selected: string; yaw:number; profile:ModelProfile|null;
  select:(id:string)=>void; rotate:()=>void; restore:()=>Promise<void>;
  importModel:(file:File, id?:string)=>Promise<void>;
}
export const useModelStore=create<ModelState>((set,get)=>({
  entries:templates, selected:templates[0].id,yaw:0,profile:null,
  select:id=>set({selected:id,yaw:0,profile:null}),rotate:()=>set(s=>({yaw:s.yaw+Math.PI/2})),
  restore:async()=>{
    const catalog=await fetch(import.meta.env.BASE_URL+'models/catalog.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[]);
    const bundled:ModelEntry[]=templates.map(t=>{const asset=Array.isArray(catalog)?catalog.find((x:any)=>x.id===t.id):undefined;return asset?{...t,source:asset.source,author:asset.author,license:asset.license,licenseUrl:asset.licenseUrl,bundled:true,rotationY:asset.rotationY,singleSheet:asset.singleSheet,url:import.meta.env.BASE_URL+'models/'+t.id+'.glb'+(typeof asset.sha256==='string'?'?v='+asset.sha256.slice(0,12):'')}:t;});
    const rows=await getModels().catch(()=>[] as StoredModel[]);
    for(const r of rows){const entry={id:r.id,name:r.name,url:URL.createObjectURL(r.blob),bundled:false,rotationY:undefined,singleSheet:undefined,source:undefined,author:undefined,license:undefined,licenseUrl:undefined};const i=bundled.findIndex(x=>x.id===r.id);if(i>=0)bundled[i]={...bundled[i],...entry};else bundled.push(entry)}
    set({entries:bundled});
  },
  importModel:async(file,id)=>{
    const sig=new Uint8Array(await file.slice(0,12).arrayBuffer());
    if(sig.length<12||String.fromCharCode(...sig.slice(0,4))!=='glTF')throw new Error('Choose a valid binary GLB model.');
    if(file.size>80*1024*1024)throw new Error('Choose a model smaller than 80 MB for iPad.');
    const selected=id??crypto.randomUUID();const old=get().entries.find(e=>e.id===selected);
    const value={id:selected,name:old?.name??file.name.replace(/\.glb$/i,''),blob:file};
    await putModel(value);
    const url=URL.createObjectURL(file);if(old?.url?.startsWith('blob:'))URL.revokeObjectURL(old.url);
    const entry={id:selected,name:value.name,url,bundled:false};
    set(s=>({entries:s.entries.some(e=>e.id===selected)?s.entries.map(e=>e.id===selected?entry:e):[...s.entries,entry],selected,yaw:0,profile:null}));
  },
}));
