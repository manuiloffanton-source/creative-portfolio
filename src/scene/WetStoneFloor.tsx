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

  const textureSize = isMobile || degraded ? 512 : 1024;
  // Power-of-two 1024px reflector + 1024px smooth PBR stone normals = pixel-free reflection & locked 60 FPS
  const reflectorResolution = degraded ? 512 : isMobile ? 768 : 1024;
  const floorY = -0.92;

  const textures = useMemo(() => createWetBasaltTextures(textureSize), [textureSize]);

  const causticMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: causticVertexShader,
        fragmentShader: causticFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0.72 },
          uModeWeights: { value: new THREE.Vector3(1, 0, 0) },
          uPulseEnergy: { value: 0 },
          uPulsePhase: { value: 0 },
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
    causticMat.uniforms.uOpacity.value = 0.72 * fade;
    causticMat.uniforms.uModeWeights.value.set(
      sceneBridge.weights[0],
      sceneBridge.weights[1],
      sceneBridge.weights[2],
    );
    causticMat.uniforms.uPulseEnergy.value = sceneBridge.pulseEnergy;
    causticMat.uniforms.uPulsePhase.value = sceneBridge.pulsePhase;

    if (floorGroupRef.current) {
      floorGroupRef.current.position.y =
        floorY - THREE.MathUtils.smoothstep(s, 0.22, 0.62) * 0.55;
    }
  });

  return (
    <group ref={floorGroupRef} position={[0, floorY, 0]}>
      {/* Circular wet basalt disc + organic feathered alphaMap (zero square boundaries) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[7.4, 96]} />
        <MeshReflectorMaterial
          resolution={reflectorResolution}
          blur={isMobile ? [160, 60] : [220, 82]}
          mixBlur={0.95}
          mixStrength={isMobile ? 1.75 : 1.98}
          mixContrast={1.08}
          mirror={0.94}
          depthScale={0}
          color="#c4cad6"
          metalness={0.32}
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

      {/* Subtle breathing concentric rainwater caustic rings synced to optical mode */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <circleGeometry args={[1.55, 64]} />
        <primitive object={causticMat} attach="material" />
      </mesh>
    </group>
  );
}
