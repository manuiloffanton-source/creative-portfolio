import type { OpticalModeId } from '../config/site';

/**
 * Shared mutable bridge between DOM/GSAP/Interactive controls and React Three Fiber.
 * Supports 3 distinct 3D sphere morphologies, deliberate drag-to-rotate inertia
 * (zero passive hover reaction!), and real-time optical pulse waves.
 */
export interface SceneBridgeState {
  progress: number;
  mode: OpticalModeId;
  /** Smoothly interpolated weights [pearl, chrome, prism] updated inside useFrame */
  weights: [number, number, number];
  /** Deliberate drag-to-rotate angular impulse (only updated while pointer button is down) */
  dragVelX: number;
  dragVelY: number;
  /** Optical pulse intensity [0..1] triggered on sphere morph or explicit Pulse button */
  pulseEnergy: number;
  /** Incrementing trigger timestamp/phase for pulse wave sweep */
  pulsePhase: number;
  inView: boolean;
  tabVisible: boolean;
}

export const sceneBridge: SceneBridgeState = {
  progress: 0,
  mode: 'pearl',
  weights: [1, 0, 0],
  dragVelX: 0,
  dragVelY: 0,
  pulseEnergy: 0,
  pulsePhase: 0,
  inView: true,
  tabVisible: true,
};
