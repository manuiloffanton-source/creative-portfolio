import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { sceneBridge } from './sceneState';

interface CameraRigProps {
  isMobile: boolean;
  reducedMotion: boolean;
}

/**
 * Edition II — Curved Orbital Crane Camera:
 * Traces a graceful cinema arc during Approach before locking dead-center into Immersion.
 * Zero mouse-hover disturbance on the orb, zero per-frame allocations.
 */
export function CameraRig({ isMobile, reducedMotion }: CameraRigProps) {
  const { camera } = useThree();
  const smoothScroll = useRef(0);
  const lookTarget = useRef(new THREE.Vector3(0, -0.24, 0));

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const damp = 1 - Math.exp(-5.6 * delta);
    smoothScroll.current += (sceneBridge.progress - smoothScroll.current) * damp;

    const s = smoothScroll.current;
    const approach = THREE.MathUtils.smoothstep(s, 0.10, 0.50);
    const immerse = THREE.MathUtils.smoothstep(s, 0.44, 0.72);

    const startZ = isMobile ? 7.2 : 6.75;
    const midZ = isMobile ? 2.55 : 2.35;
    const endZ = isMobile ? 1.48 : 1.56;

    const targetZ = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(startZ, midZ, approach),
      endZ,
      immerse,
    );

    // Subtle cinema crane arc peaking gracefully mid-approach, settling back to 0 for immersion
    const craneArcX = reducedMotion
      ? 0
      : Math.sin(approach * Math.PI) * (1 - immerse) * (isMobile ? 0.16 : 0.44);

    const startY = isMobile ? 0.14 : 0.20;
    const endY = isMobile ? 0.14 : 0.24;
    const cinemaBreath = reducedMotion
      ? 0
      : Math.sin(state.clock.elapsedTime * 0.35) * 0.018 * (1 - immerse);
    const targetY = THREE.MathUtils.lerp(startY, endY, approach) + cinemaBreath;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, craneArcX, damp);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, damp);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, damp);

    const lookYStart = isMobile ? -0.22 : -0.26;
    const lookYEnd = isMobile ? 0.14 : 0.24;
    const desiredLookY = THREE.MathUtils.lerp(lookYStart, lookYEnd, approach);

    lookTarget.current.set(0, desiredLookY, 0);
    camera.lookAt(lookTarget.current);
  });

  return null;
}
