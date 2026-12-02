import { useEffect, useState } from 'react';

export interface EnvironmentCapabilities {
  webglSupported: boolean;
  prefersReducedMotion: boolean;
  isTouchDevice: boolean;
}

function detectWebGL(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { powerPreference: 'high-performance' }) ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    if (!gl) return false;
    const loseExt = (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context');
    loseExt?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function useWebGLSupport(): EnvironmentCapabilities {
  const [state, setState] = useState<EnvironmentCapabilities>(() => ({
    webglSupported: detectWebGL(),
    prefersReducedMotion:
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    isTouchDevice:
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches,
  }));

  useEffect(() => {
    const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointerMedia = window.matchMedia('(pointer: coarse)');

    const onChange = () => {
      setState((prev) => ({
        ...prev,
        prefersReducedMotion: motionMedia.matches,
        isTouchDevice: pointerMedia.matches,
      }));
    };

    motionMedia.addEventListener('change', onChange);
    pointerMedia.addEventListener('change', onChange);
    return () => {
      motionMedia.removeEventListener('change', onChange);
      pointerMedia.removeEventListener('change', onChange);
    };
  }, []);

  return state;
}
