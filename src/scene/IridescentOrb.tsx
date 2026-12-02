import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sceneBridge } from './sceneState';
import {
  crystalShellFragmentShader,
  crystalShellVertexShader,
  orbFragmentShader,
  orbVertexShader,
} from './shaders/orbShaders';

interface IridescentOrbProps {
  isMobile: boolean;
  reducedMotion: boolean;
}

/**
 * Edition II — Dual-Shell Optical Artifact:
 * 1. Sculpted refracted liquid-silk core with real-time PEARL / CHROME / PRISM morphing
 * 2. Concentric outer crystal meniscus shell delivering crisp chromatic rim & glass thickness
 * Intentionally sovereign & undisturbed by cursor hover.
 */
export function IridescentOrb({
  isMobile,
  reducedMotion,
}: IridescentOrbProps) {
  const groupRef = useRef<THREE.Group>(null);
  const coreMeshRef = useRef<THREE.Mesh>(null);
  const smoothScroll = useRef(0);

  const segments = isMobile ? 64 : 128;
  const baseRadius = isMobile ? 0.95 : 1.05;
  const baseY = isMobile ? 0.14 : 0.24;

  const coreGeo = useMemo(
    () => new THREE.SphereGeometry(baseRadius, segments, segments),
    [baseRadius, segments],
  );

  const shellGeo = useMemo(
    () => new THREE.SphereGeometry(baseRadius * 1.015, segments, segments),
    [baseRadius, segments],
  );

  const coreMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: orbVertexShader,
        fragmentShader: orbFragmentShader,
        uniforms: {
          uTime: { value: 1.55 },
          uImmersion: { value: 0 },
          uModeWeights: { value: new THREE.Vector3(1, 0, 0) },
        },
        transparent: false,
        depthWrite: true,
      }),
    [],
  );

  const shellMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: crystalShellVertexShader,
        fragmentShader: crystalShellFragmentShader,
        uniforms: {
          uTime: { value: 1.55 },
          uImmersion: { value: 0 },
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
      coreGeo.dispose();
      shellGeo.dispose();
      coreMat.dispose();
      shellMat.dispose();
    };
  }, [coreGeo, shellGeo, coreMat, shellMat]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const elapsed = state.clock.elapsedTime;

    const damp = 1 - Math.exp(-5.5 * delta);
    const modeDamp = 1 - Math.exp(-4.2 * delta);

    smoothScroll.current += (sceneBridge.progress - smoothScroll.current) * damp;

    // Smooth real-time morph between PEARL [1,0,0], CHROME [0,1,0], PRISM [0,0,1]
    const targetP = sceneBridge.mode === 'pearl' ? 1 : 0;
    const targetC = sceneBridge.mode === 'chrome' ? 1 : 0;
    const targetR = sceneBridge.mode === 'prism' ? 1 : 0;

    sceneBridge.weights[0] += (targetP - sceneBridge.weights[0]) * modeDamp;
    sceneBridge.weights[1] += (targetC - sceneBridge.weights[1]) * modeDamp;
    sceneBridge.weights[2] += (targetR - sceneBridge.weights[2]) * modeDamp;

    const [wP, wC, wR] = sceneBridge.weights;
    const s = smoothScroll.current;
    const immersion = THREE.MathUtils.smoothstep(s, 0.36, 0.72);

    if (!reducedMotion) {
      const step = delta * (0.95 + immersion * 0.32);
      coreMat.uniforms.uTime.value += step;
      shellMat.uniforms.uTime.value += step;
    }

    coreMat.uniforms.uImmersion.value = immersion;
    coreMat.uniforms.uModeWeights.value.set(wP, wC, wR);

    shellMat.uniforms.uImmersion.value = immersion;
    shellMat.uniforms.uModeWeights.value.set(wP, wC, wR);

    if (groupRef.current && coreMeshRef.current) {
      const hoverAmp = reducedMotion ? 0 : 0.044 * (1 - immersion * 0.85);
      groupRef.current.position.y = baseY + Math.sin(elapsed * 0.72) * hoverAmp;

      if (!reducedMotion) {
        coreMeshRef.current.rotation.y = elapsed * 0.11 + s * 0.78;
        coreMeshRef.current.rotation.x = Math.sin(elapsed * 0.17) * 0.055;
        coreMeshRef.current.rotation.z = Math.cos(elapsed * 0.14) * 0.03;
      }

      groupRef.current.scale.setScalar(1.0 + immersion * 0.35);
    }
  });

  return (
    <group ref={groupRef} position={[0, baseY, 0]}>
      <mesh ref={coreMeshRef} geometry={coreGeo} material={coreMat} />
      <mesh geometry={shellGeo} material={shellMat} />
    </group>
  );
}
