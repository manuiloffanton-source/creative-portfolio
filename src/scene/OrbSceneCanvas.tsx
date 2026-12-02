import { useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { StudioEnvironment } from './StudioEnvironment';
import { IridescentOrb } from './IridescentOrb';
import { WetStoneFloor } from './WetStoneFloor';
import { CameraRig } from './CameraRig';
import { StaticOrbFallback } from './StaticOrbFallback';
import { sceneBridge } from './sceneState';

interface OrbSceneCanvasProps {
  isMobile: boolean;
  reducedMotion: boolean;
  active: boolean;
  onReady?: () => void;
}

function RenderLifecycleController({ active }: { active: boolean }) {
  const { setFrameloop, invalidate } = useThree();

  useEffect(() => {
    const syncLoop = () => {
      const visible = document.visibilityState === 'visible';
      sceneBridge.tabVisible = visible;
      sceneBridge.inView = active;

      if (active && visible) {
        setFrameloop('always');
        invalidate();
      } else {
        setFrameloop('demand');
      }
    };

    syncLoop();
    document.addEventListener('visibilitychange', syncLoop);
    return () => document.removeEventListener('visibilitychange', syncLoop);
  }, [active, setFrameloop, invalidate]);

  return null;
}

export default function OrbSceneCanvas({
  isMobile,
  reducedMotion,
  active,
  onReady,
}: OrbSceneCanvasProps) {
  const [dpr, setDpr] = useState<[number, number]>(isMobile ? [1, 1.35] : [1, 1.5]);
  const [degraded, setDegraded] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    setDpr(isMobile ? [1, 1.35] : [1, 1.5]);
  }, [isMobile]);

  if (contextLost) {
    return <StaticOrbFallback />;
  }

  return (
    <div className="orb-canvas-wrap" aria-hidden="true">
      <Canvas
        dpr={dpr}
        camera={{
          position: [0, isMobile ? 0.14 : 0.20, isMobile ? 7.2 : 6.75],
          fov: isMobile ? 40 : 34,
          near: 0.1,
          far: 40,
        }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          onReady?.();
          const canvas = gl.domElement;
          const handleLost = (e: Event) => {
            e.preventDefault();
            setContextLost(true);
          };
          canvas.addEventListener('webglcontextlost', handleLost, false);
        }}
      >
        <PerformanceMonitor
          onDecline={() => {
            setDegraded(true);
            setDpr([1, 1.1]);
          }}
          onIncline={() => {
            setDegraded(false);
            setDpr(isMobile ? [1, 1.35] : [1, 1.5]);
          }}
        />
        <RenderLifecycleController active={active} />
        <StudioEnvironment />
        <IridescentOrb isMobile={isMobile} reducedMotion={reducedMotion} />
        <WetStoneFloor
          isMobile={isMobile}
          degraded={degraded}
          reducedMotion={reducedMotion}
        />
        <CameraRig isMobile={isMobile} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
