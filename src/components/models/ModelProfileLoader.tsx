import React,{Suspense,useEffect,useMemo} from 'react';
import {useGLTF} from '@react-three/drei';
import {useModelStore} from '../../store/modelStore';
import {makeModelProfile} from '../../utils/modelProjection';

class ProfileBoundary extends React.Component<{children:React.ReactNode},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?null:this.props.children}
}
function LoadedProfile({url,rotationY}:{url:string;rotationY:number}) {
  // useGLTF shares the same loader cache as the viewport. It doesn't require WebGL.
  const {scene}=useGLTF(url);
  const profile=useMemo(()=>makeModelProfile(scene,rotationY,url),[scene,rotationY,url]);
  useEffect(()=>{
    useModelStore.setState({profile});
    return()=>{if(useModelStore.getState().profile===profile)useModelStore.setState({profile:null})};
  },[profile]);
  return null;
}
export function ModelProfileLoader() {
  const entry=useModelStore(s=>s.entries.find(e=>e.id===s.selected));
  if(!entry?.url)return null;
  return <ProfileBoundary key={entry.url}><Suspense fallback={null}><LoadedProfile url={entry.url} rotationY={entry.rotationY??0}/></Suspense></ProfileBoundary>;
}
