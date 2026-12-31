import React,{useEffect,useRef,useState} from 'react';
import { useModelStore } from '../../store/modelStore';
export const ModelBar:React.FC=()=>{
 const {entries,selected,select,rotate,importModel,restore}=useModelStore();
 const entry=entries.find(e=>e.id===selected);
 const file=useRef<HTMLInputElement>(null);const target=useRef<string|undefined>(undefined);
 const [message,setMessage]=useState('');
 useEffect(()=>{restore().catch(e=>setMessage(String(e)))},[restore]);
 function pick(id?:string){target.current=id;file.current?.click()}
 return <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-surface-900 border-b border-surface-800 text-xs">
 <label htmlFor="model-select" className="font-semibold">Model</label>
 <select id="model-select" value={selected} onChange={e=>{select(e.target.value);setMessage('')}} className="bg-surface-800 rounded-lg p-2 max-w-48">
 {entries.map(e=><option key={e.id} value={e.id}>{e.name}{e.url?'':' — import GLB'}</option>)}
 </select>
 <button className="bg-primary-600 rounded-lg px-3 py-2" onClick={()=>pick(selected)}>{entry?.url?'Replace GLB':'Import GLB'}</button>
 <button className="bg-surface-800 rounded-lg px-3 py-2" onClick={()=>pick()}>+ Add model</button>
 {entry?.url&&<button className="bg-surface-800 rounded-lg px-3 py-2" onClick={rotate}>Rotate model 90°</button>}
 {entry?.source&&<a href={entry.source} target="_blank" rel="noreferrer" className="text-primary-300 underline">{entry.bundled?entry.author??'Model source':'Model candidate'}</a>}
 {entry?.licenseUrl&&<a href={entry.licenseUrl} target="_blank" rel="noreferrer" className="underline text-surface-300">{entry.license}</a>}
 <input ref={file} type="file" accept=".glb,model/gltf-binary" hidden onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{setMessage('Importing…');await importModel(f,target.current);setMessage('Saved on this device')}catch(err){setMessage(String(err))}}}/>
 {message&&<span role="status" className="text-surface-200">{message}</span>}
 </div>
}
