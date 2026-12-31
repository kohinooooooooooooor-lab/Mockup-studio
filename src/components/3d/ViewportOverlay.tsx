import React from 'react';
import { RotateCw, Sun, Grid3X3, Compass, Move, Palette } from 'lucide-react';
import { useSceneStore, LightingPreset } from '../../store/sceneStore';
import { useEditorStore } from '../../store/editorStore';

export const ViewportOverlay: React.FC = () => {
  const cameraPreset = useSceneStore((s) => s.cameraPreset);
  const setCameraPreset = useSceneStore((s) => s.setCameraPreset);
  const lightingPreset = useSceneStore((s) => s.lightingPreset);
  const setLightingPreset = useSceneStore((s) => s.setLightingPreset);
  const isTurntableActive = useSceneStore((s) => s.isTurntableActive);
  const toggleTurntable = useSceneStore((s) => s.toggleTurntable);
  const wireframe = useSceneStore((s) => s.wireframe);
  const toggleWireframe = useSceneStore((s) => s.toggleWireframe);
  const placementMode=useSceneStore(s=>s.placementMode);
  const setPlacementMode=useSceneStore(s=>s.setPlacementMode);
  const backgroundColor=useSceneStore(s=>s.backgroundColor);
  const setBackgroundColor=useSceneStore(s=>s.setBackgroundColor);
  const layers=useEditorStore(s=>s.layers);
  const selected=useEditorStore(s=>s.selectedLayerId);
  const selectable=layers.filter(l=>l.visible&&!l.locked);
  const activeLayer=selectable.find(l=>l.id===selected);
  const selectLayer=(id:string)=>{
    const layer=selectable.find(l=>l.id===id);
    if(layer)useEditorStore.setState({activeZone:layer.zone,selectedLayerId:id});
  };
  const toggleMove=()=>{
    if(!placementMode&&!activeLayer&&selectable.length)selectLayer(selectable[selectable.length-1].id);
    setPlacementMode(!placementMode);
  };
  const activeZone = useEditorStore((s) => s.activeZone);

  const lightingPresets: { id: LightingPreset; label: string; icon: string }[] = [
    { id: 'studio_clean', label: 'Studio Clean', icon: '⚪' },
    { id: 'warm_sunset', label: 'Warm Sunset', icon: '🌅' },
    { id: 'cyber_neon', label: 'Cyber Neon', icon: '🟣' },
    { id: 'daylight', label: 'Daylight', icon: '☀️' },
    { id: 'dramatic', label: 'Dramatic Dark', icon: '🌑' },
  ];

  const cycleLighting = () => {
    const ids = lightingPresets.map((l) => l.id);
    const currIdx = ids.indexOf(lightingPreset);
    const nextIdx = (currIdx + 1) % ids.length;
    setLightingPreset(ids[nextIdx]);
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-4 z-10 select-none">
      {/* Top Controls Bar */}
      <div className="flex flex-col gap-2 pointer-events-none mt-12 lg:mt-0">
      <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
        {/* Left: View Badge & 3D Perspective Angle */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Desktop-only view badge */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-surface-900/80 backdrop-blur-md rounded-xl border border-surface-800 shadow-lg text-xs font-semibold text-surface-200">
            <span className="w-2 h-2 rounded-full bg-success-400 animate-pulse" />
            <span className="capitalize">{activeZone.replace('_', ' ')} View</span>
          </div>

          <button
            onClick={() => setCameraPreset('isometric')}
            title="Switch to 3D Isometric Perspective"
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold backdrop-blur-md border transition-all ${
              cameraPreset === 'isometric'
                ? 'bg-primary-600 border-primary-500 text-white shadow-md shadow-primary-600/30'
                : 'bg-surface-900/80 border-surface-800 text-surface-300 hover:text-white hover:bg-surface-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-primary-400" />
            <span>3D Angle</span>
          </button>
        </div>

        {/* Right: Lighting & Wireframe Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Desktop: Full 5-preset lighting bar */}
          <div className="hidden md:flex items-center gap-1 p-1 bg-surface-900/80 backdrop-blur-md rounded-xl border border-surface-800 shadow-lg">
            <div className="px-2 py-1 text-surface-400 text-xs flex items-center gap-1 font-medium">
              <Sun className="w-3.5 h-3.5 text-accent-400" />
              <span className="hidden sm:inline">Light:</span>
            </div>
            {lightingPresets.map((l) => (
              <button
                key={l.id}
                title={l.label}
                onClick={() => setLightingPreset(l.id)}
                className={`p-1.5 px-2 rounded-lg text-xs transition-all ${
                  lightingPreset === l.id
                    ? 'bg-surface-700 text-white shadow font-semibold'
                    : 'text-surface-400 hover:text-white hover:bg-surface-800'
                }`}
              >
                <span>{l.icon}</span>
              </button>
            ))}
          </div>

          {/* Mobile: Compact cycle button */}
          <button
            onClick={cycleLighting}
            title={`Cycle Light: ${lightingPresets.find((l) => l.id === lightingPreset)?.label}`}
            className="flex md:hidden items-center gap-1 px-2.5 py-1.5 bg-surface-900/80 backdrop-blur-md rounded-xl border border-surface-800 text-xs font-semibold text-surface-200"
          >
            <Sun className="w-3.5 h-3.5 text-accent-400" />
            <span>{lightingPresets.find((l) => l.id === lightingPreset)?.icon}</span>
          </button>

          <button
            onClick={toggleWireframe}
            title="Toggle Wireframe Mesh"
            className={`p-1.5 sm:p-2 rounded-xl border backdrop-blur-md transition-all ${
              wireframe
                ? 'bg-primary-600 border-primary-500 text-white'
                : 'bg-surface-900/80 border-surface-800 text-surface-400 hover:text-white hover:bg-surface-800'
            }`}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap justify-between gap-2 items-start pointer-events-none">
        <div className="flex items-center gap-1 p-1 rounded-xl border border-surface-800 bg-surface-900/95 shadow-lg pointer-events-auto">
          <button type="button" disabled={!selectable.length} aria-pressed={placementMode}
            onClick={toggleMove} title="Move selected print by tapping or dragging on the model"
            className={`flex items-center gap-1.5 px-2.5 min-h-10 rounded-lg text-xs font-bold disabled:opacity-40 ${placementMode?"bg-primary-600 text-white":"text-surface-100 hover:bg-surface-700"}`}>
            <Move className="w-4 h-4"/>{placementMode?'Done moving':'Move print'}
          </button>
          {selectable.length>0&&<select aria-label="Print to move" value={activeLayer?.id??''}
            onChange={e=>selectLayer(e.target.value)} className="max-w-[130px] min-h-10 bg-surface-800 text-surface-100 rounded-lg px-2 text-xs">
            <option value="" disabled>Select print</option>
            {selectable.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}
          </select>}
        </div>
        <div className="flex gap-1.5 items-center rounded-xl p-1.5 bg-surface-900/95 border border-surface-800 shadow-lg pointer-events-auto">
          <Palette className="w-4 h-4 text-surface-300 ml-1" />
          <span className="text-xs text-surface-200">Background</span>
          {['#F5F5F5','#C9CDD2','#777C85','#111827'].map(c=><button key={c} type="button" aria-label={`Background ${c}`} aria-pressed={backgroundColor.toUpperCase()===c} onClick={()=>setBackgroundColor(c)}
            style={{backgroundColor:c}} className={`w-8 h-8 rounded-md border ${backgroundColor.toUpperCase()===c?'ring-2 ring-primary-400 border-white':'border-surface-600'}`}/>)}
          <input type="color" aria-label="Custom background color" title="Custom background color" value={backgroundColor} onChange={e=>setBackgroundColor(e.target.value)} className="w-9 h-9 rounded-md bg-surface-800 cursor-pointer"/>
        </div>
      </div>
      {placementMode&&<div className="self-start px-3 py-2 rounded-lg bg-primary-700 text-white text-xs shadow-lg">Tap or drag the print onto the surface. Tap Done moving to orbit.</div>}
      </div>

      {/* Bottom Floating Bar */}
      <div className="flex items-end justify-between pointer-events-auto mb-20 lg:mb-0">
        <button
          onClick={toggleTurntable}
          className={`flex items-center gap-2 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-semibold backdrop-blur-md border transition-all duration-200 shadow-xl ${
            isTurntableActive
              ? 'bg-gradient-to-r from-secondary-500 to-secondary-600 border-secondary-400 text-white shadow-secondary-500/25 animate-pulse'
              : 'bg-surface-900/80 border-surface-800 text-surface-200 hover:bg-surface-800'
          }`}
        >
          <RotateCw className={`w-3.5 h-3.5 ${isTurntableActive ? 'animate-spin' : ''}`} />
          <span>{isTurntableActive ? 'Turntable' : '360° Spin'}</span>
        </button>

        <div className="hidden md:flex items-center gap-3 px-3 py-1.5 bg-surface-950/70 backdrop-blur-md rounded-xl border border-surface-800/80 text-[11px] text-surface-400 font-medium">
          <span>{placementMode ? "• Tap or drag: Move print" : "• Drag: Rotate"}</span>
          <span>• Scroll: Zoom</span>
          <span>• Right Click: Pan</span>
        </div>
      </div>
    </div>
  );
};
