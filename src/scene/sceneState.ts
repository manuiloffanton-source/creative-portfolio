import type { OpticalModeId } from '../config/site';

/**
 * Shared mutable bridge between DOM/GSAP/Mode controls and React Three Fiber.
 * Enables smooth real-time shader morphing and scroll choreography with zero per-frame React re-renders.
 */
export interface SceneBridgeState {
  progress: number;
  mode: OpticalModeId;
  /** Smoothly interpolated weights [pearl, chrome, prism] updated inside useFrame */
  weights: [number, number, number];
  inView: boolean;
  tabVisible: boolean;
}

export const sceneBridge: SceneBridgeState = {
  progress: 0,
  mode: 'pearl',
  weights: [1, 0, 0],
  inView: true,
  tabVisible: true,
};
