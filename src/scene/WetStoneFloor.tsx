import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { createWetBasaltTextures } from './stoneTextures';
import { sceneBridge } from './sceneState';
import { causticFragmentShader, causticVertexShader } from './shaders/orbShaders';

interface WetStoneFloorProps {
  isMobile: boolean;
  degraded: boolean;
  reducedMotion: boolean;
}

export function WetStoneFloor({
  isMobile,
  degraded,
  reducedMotion,
}: WetStoneFloorProps) {
  const floorGroupRef = useRef<THREE.Group>(null);

  const textureSize = isMobile || degraded ? 384 : 512;
  // Crisp high-res reflection (1024 desktop / 512 mobile) with fast 4-noise orb shader = 60 FPS
  const reflectorResolution = degraded ? 384 : isMobile ? 512 : 1024;
  const floorY = -0.95;

  const textures = useMemo(() => createWetBasaltTextures(textureSize), [textureSize]);

  const causticMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: causticVertexShader,
        fragmentShader: causticFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.55 },
          uModeWeights: { value: new THREE.Vector3(1, 0, 0) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      textures.dispose();
      causticMat.dispose();
    };
  }, [textures, causticMat]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const s = sceneBridge.progress;
    const fade = 1 - THREE.MathUtils.smoothstep(s, 0.28, 0.56);

    if (!reducedMotion) {
      causticMat.uniforms.uTime.value += delta;
    }
    causticMat.uniforms.uOpacity.value = 0.55 * fade;
    causticMat.uniforms.uModeWeights.value.set(
      sceneBridge.weights[0],
      sceneBridge.weights[1],
      sceneBridge.weights[2],
    );

    if (floorGroupRef.current) {
      floorGroupRef.current.position.y =
        floorY - THREE.MathUtils.smoothstep(s, 0.22, 0.62) * 0.55;
    }
  });

  return (
    <group ref={floorGroupRef} position={[0, floorY, 0]}>
      {/* Circular wet basalt disc + feathered organic alphaMap -> crisp natural reflection, zero square edges */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[7.8, 96]} />
        <MeshReflectorMaterial
          resolution={reflectorResolution}
          blur={isMobile ? [40, 14] : [56, 18]}
          mixBlur={0.34}
          mixStrength={isMobile ? 1.48 : 1.62}
          mixContrast={1.06}
          mirror={0.94}
          depthScale={0}
          color="#ccd2de"
          metalness={0.28}
          roughness={1.0}
          transparent
          depthWrite={false}
          map={textures.colorMap}
          normalMap={textures.normalMap}
          normalScale={new THREE.Vector2(1, 1)}
          roughnessMap={textures.roughnessMap}
          alphaMap={textures.alphaMap}
        />
      </mesh>

      {/* Restrained optical contact water-glint directly under the lowest point of the orb */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0.04]}>
        <circleGeometry args={[1.15, 48]} />
        <primitive object={causticMat} attach="material" />
      </mesh>
    </group>
  );
}
