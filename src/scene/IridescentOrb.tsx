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
 * Three Distinct 3D Sculptural Spheres in One Unified Zero-Hitch Shader:
 * - 01 PEARL: Smooth levitating silk-iridescent crystal sphere
 * - 02 CHROME: Sculpted undulating molten liquid-mercury sphere
 * - 03 PRISM: 12-flute helical cut obsidian-crystal sphere with RGB dispersion
 *
 * Deliberate drag-to-rotate inertia only (zero passive mouse-hover disturbance!).
 */
export function IridescentOrb({
  isMobile,
  reducedMotion,
}: IridescentOrbProps) {
  const groupRef = useRef<THREE.Group>(null);
  const coreMeshRef = useRef<THREE.Mesh>(null);
  const smoothScroll = useRef(0);
  const userRot = useRef({ x: 0, y: 0 });

  const segments = isMobile ? 64 : 96;
  const baseRadius = isMobile ? 0.96 : 1.07;
  const baseY = isMobile ? 0.14 : 0.24;

  const coreGeo = useMemo(
    () => new THREE.SphereGeometry(baseRadius, segments, segments),
    [baseRadius, segments],
  );

  const shellGeo = useMemo(
    () => new THREE.SphereGeometry(baseRadius * 1.015, isMobile ? 48 : 80, isMobile ? 48 : 80),
    [baseRadius, isMobile],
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
          uPulseEnergy: { value: 0 },
          uPulsePhase: { value: 0 },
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
    const modeDamp = 1 - Math.exp(-4.6 * delta);

    smoothScroll.current += (sceneBridge.progress - smoothScroll.current) * damp;

    // Smooth real-time 3D geometry & optical morph between PEARL [1,0,0], CHROME [0,1,0], PRISM [0,0,1]
    const targetP = sceneBridge.mode === 'pearl' ? 1 : 0;
    const targetC = sceneBridge.mode === 'chrome' ? 1 : 0;
    const targetR = sceneBridge.mode === 'prism' ? 1 : 0;

    sceneBridge.weights[0] += (targetP - sceneBridge.weights[0]) * modeDamp;
    sceneBridge.weights[1] += (targetC - sceneBridge.weights[1]) * modeDamp;
    sceneBridge.weights[2] += (targetR - sceneBridge.weights[2]) * modeDamp;

    // Advance & decay optical pulse shockwave smoothly
    if (sceneBridge.pulseEnergy > 0.002) {
      sceneBridge.pulsePhase = Math.min(1.2, sceneBridge.pulsePhase + delta * 1.15);
      sceneBridge.pulseEnergy *= Math.exp(-2.3 * delta);
      if (sceneBridge.pulseEnergy < 0.003) {
        sceneBridge.pulseEnergy = 0;
      }
    }

    // Apply deliberate drag-to-rotate momentum (decays smoothly to 0 after release)
    userRot.current.y += sceneBridge.dragVelX * delta * 5.2;
    userRot.current.x = THREE.MathUtils.clamp(
      userRot.current.x + sceneBridge.dragVelY * delta * 3.8,
      -0.85,
      0.85,
    );
    sceneBridge.dragVelX *= Math.exp(-4.2 * delta);
    sceneBridge.dragVelY *= Math.exp(-4.2 * delta);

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
    coreMat.uniforms.uPulseEnergy.value = sceneBridge.pulseEnergy;
    coreMat.uniforms.uPulsePhase.value = sceneBridge.pulsePhase;

    shellMat.uniforms.uImmersion.value = immersion;
    shellMat.uniforms.uModeWeights.value.set(wP, wC, wR);

    if (groupRef.current && coreMeshRef.current) {
      const hoverAmp = reducedMotion ? 0 : 0.044 * (1 - immersion * 0.85);
      groupRef.current.position.y = baseY + Math.sin(elapsed * 0.72) * hoverAmp;

      if (!reducedMotion) {
        coreMeshRef.current.rotation.y =
          elapsed * 0.12 + s * 0.78 + userRot.current.y;
        coreMeshRef.current.rotation.x =
          Math.sin(elapsed * 0.17) * 0.055 + userRot.current.x;
        coreMeshRef.current.rotation.z = Math.cos(elapsed * 0.14) * 0.03;
      }

      // Subtle breathing scale kick on optical morph pulse
      const pulseScale = 1.0 + sceneBridge.pulseEnergy * 0.025;
      groupRef.current.scale.setScalar((1.0 + immersion * 0.35) * pulseScale);
    }
  });

  return (
    <group ref={groupRef} position={[0, baseY, 0]}>
      <mesh ref={coreMeshRef} geometry={coreGeo} material={coreMat} />
      <mesh geometry={shellGeo} material={shellMat} />
    </group>
  );
}
