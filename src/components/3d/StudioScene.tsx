import React, { useEffect, useRef, Suspense } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Float } from '@react-three/drei';
import * as THREE from 'three';
import { StudioLighting } from './StudioLighting';
import { useModelStore } from '../../store/modelStore';
import { TShirtModel } from './TShirtModel';
import { ViewportOverlay } from './ViewportOverlay';
import { useSceneStore } from '../../store/sceneStore';

// Camera controller helper to smoothly reposition camera on preset changes
const CameraManager: React.FC = () => {
  const { camera } = useThree();
  const cameraPreset = useSceneStore((s) => s.cameraPreset);
  const controlsRef = useRef<any>(null);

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

    camera.position.set(targetPos.x, targetPos.y, targetPos.z);
    camera.lookAt(lookTarget);
    if (controlsRef.current) {
      controlsRef.current.target.copy(lookTarget);
      controlsRef.current.update();
    }
  }, [cameraPreset, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping={true}
      dampingFactor={0.06}
      minDistance={1.2}
      maxDistance={6.0}
      maxPolarAngle={Math.PI * 0.9}
      minPolarAngle={0.1}
    />
  );
};

class ModelErrorBoundary extends React.Component<{children:React.ReactNode}, {failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed
    ? <div className="h-full p-6 flex items-center justify-center text-center">Could not render this GLB. Choose a different file or replace the model.</div>
    : this.props.children}
}
interface StudioSceneProps {
  canvasRef?: React.RefObject<HTMLCanvasElement>;
}

export const StudioScene: React.FC<StudioSceneProps> = ({ canvasRef }) => {
  const entry=useModelStore(s=>s.entries.find(e=>e.id===s.selected));
  if(!entry?.url) return <div className="h-full flex items-center justify-center text-center p-6 text-surface-300"><div><h2 className="text-lg font-semibold">Choose a GLB model</h2><p className="mt-2 text-sm">Import a model in the toolbar. Your files stay on this device.</p></div></div>;
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 overflow-hidden select-none">
      <ModelErrorBoundary key={entry.url}>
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
        dpr={[1, 1.5]}
        shadows
        className="w-full h-full cursor-grab active:cursor-grabbing"
      >
        <Suspense fallback={null}>
          <CameraManager />
          <StudioLighting />

          {/* 3D GLB Garment Model with subtle organic float */}
          <Float
            speed={1.0}
            rotationIntensity={0.05}
            floatIntensity={0}
            floatingRange={[-0.03, 0.03]}
          >
            <TShirtModel key={entry.url} url={entry.url} />
          </Float>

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
