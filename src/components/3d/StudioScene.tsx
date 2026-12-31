import React, { useEffect, useRef, Suspense } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { StudioLighting } from './StudioLighting';
import { useModelStore } from '../../store/modelStore';
import { TShirtModel } from './TShirtModel';
import { ViewportOverlay } from './ViewportOverlay';
import { useSceneStore } from '../../store/sceneStore';

// Camera controller helper to smoothly reposition camera on preset changes
const CameraManager: React.FC = () => {
  const { camera,size:viewport } = useThree();
  const profile=useModelStore(s=>s.profile?.url===s.entries.find(e=>e.id===s.selected)?.url?s.profile:null);
  const cameraPreset = useSceneStore((s) => s.cameraPreset);
  const controlsRef = useRef<any>(null);
  const placementMode = useSceneStore(s=>s.placementMode);

  useEffect(() => {
    let targetPos = new THREE.Vector3(0, 0, 2.6);
    let lookTarget = new THREE.Vector3(0, -0.05, 0);

    switch (cameraPreset) {
      case 'front':
        targetPos.set(0, 0, 2.6);
        break;
      case 'back':
        targetPos.set(0, 0, -2.6);
        break;
      case 'sleeve_left':
        targetPos.set(-2.2, 0.1, 1.4);
        break;
      case 'sleeve_right':
        targetPos.set(2.2, 0.1, 1.4);
        break;
      case 'isometric':
        targetPos.set(1.8, 1.2, 2.2);
        break;
      case 'hero':
        targetPos.set(1.5, -0.2, 2.0);
        break;
    }

    // Fit the complete model in the current viewport, including a narrow
    // Split panel. Leave a margin rather than clipping a wide patch or flag.
    if(profile&&camera instanceof THREE.PerspectiveCamera&&viewport.width>0&&viewport.height>0){
      const direction=targetPos.clone().sub(lookTarget).normalize();
      const right=new THREE.Vector3(0,1,0).cross(direction).normalize();
      const up=direction.clone().cross(right).normalize();
      const half=profile.size.clone().multiplyScalar(.5);
      const extent=(v:THREE.Vector3)=>Math.abs(v.x)*half.x+Math.abs(v.y)*half.y+Math.abs(v.z)*half.z;
      const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
      const ratio=viewport.width/viewport.height;
      const distance=(Math.max(extent(right)/(tan*ratio),extent(up)/tan)+extent(direction))*1.16;
      targetPos.copy(lookTarget).addScaledVector(direction,Math.max(1.25,distance));
    }
    camera.position.set(targetPos.x, targetPos.y, targetPos.z);
    camera.lookAt(lookTarget);
    if (controlsRef.current) {
      controlsRef.current.target.copy(lookTarget);
      controlsRef.current.update();
    }
  }, [cameraPreset, camera,profile,viewport.width,viewport.height]);

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={!placementMode}
      enableDamping={true}
      dampingFactor={0.06}
      minDistance={1.2}
      maxDistance={12.0}
      maxPolarAngle={Math.PI * 0.9}
      minPolarAngle={0.1}
    />
  );
};

class ModelErrorBoundary extends React.Component<{children:React.ReactNode;url:string}, {failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed
    ? <div className="h-full p-6 flex flex-col gap-3 items-center justify-center text-center"><p>Could not render this GLB.</p><button className="px-4 py-2 rounded-lg bg-blue-600 text-white" onClick={()=>{useGLTF.clear(this.props.url);this.setState({failed:false})}}>Retry model</button><p className="text-sm">If retry fails, choose a different model or reopen the app.</p></div>
    : this.props.children}
}
interface StudioSceneProps {
  canvasRef?: React.RefObject<HTMLCanvasElement>;
}

export const StudioScene: React.FC<StudioSceneProps> = ({ canvasRef }) => {
  const backgroundColor=useSceneStore(s=>s.backgroundColor);
  const placementMode=useSceneStore(s=>s.placementMode);
  const entry=useModelStore(s=>s.entries.find(e=>e.id===s.selected));
  if(!entry?.url) return <div className="h-full flex items-center justify-center text-center p-6 text-surface-300"><div><h2 className="text-lg font-semibold">Choose a GLB model</h2><p className="mt-2 text-sm">Import a model in the toolbar. Your files stay on this device.</p></div></div>;
  return (
    <div className="relative w-full h-full overflow-hidden select-none" style={{backgroundColor}}>
      <ModelErrorBoundary key={entry.url} url={entry.url}>
      {/* 3D WebGL Canvas */}
      <Canvas
        ref={canvasRef as any}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
        camera={{ position: [0, 0, 2.6], fov: 45 }}
        dpr={[1, typeof window!=='undefined' && window.matchMedia('(pointer: coarse)').matches ? 1.5 : 2]}
        shadows
        className={`w-full h-full ${placementMode ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"}`}
        style={{touchAction:"none"}}
      >
        <Suspense fallback={<Html center><div className="whitespace-nowrap rounded-lg px-3 py-2 bg-surface-900/90 text-white text-sm">Loading 3D model…</div></Html>}>
          <CameraManager />
          <StudioLighting />

          <TShirtModel key={entry.url} url={entry.url} />

          {/* Soft Contact Ground Shadows */}
          <ContactShadows
            position={[0, -1.05, 0]}
            opacity={0.65}
            scale={4}
            blur={2.0}
            far={3}
            color="#000000"
          />
        </Suspense>
      </Canvas>
      </ModelErrorBoundary>

      {/* Floating Viewport Overlay */}
      <ViewportOverlay />
    </div>
  );
};
