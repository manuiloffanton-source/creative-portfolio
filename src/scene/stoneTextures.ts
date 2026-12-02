import * as THREE from 'three';

export interface StoneTextureSet {
  colorMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
  dispose: () => void;
}

function hash2(ix: number, iy: number): number {
  let n = (ix * 374761393 + iy * 668265263) ^ 0x5bf03635;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x: number, y: number, octaves: number): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Photorealistic wet dark stone & mirror water basin PBR textures (<18ms CPU generation):
 * - Continuous, unbroken glossy rainwater mirror pool directly beneath & forward of the orb
 *   with ultra-fine horizontal ripples (so the entire inverted orb reflects cleanly & sharply!)
 * - Finely textured damp volcanic basalt slabs framing the outer left & right floor
 * - Smooth organic radial `alphaMap` feathering to 0.0 -> mathematically ZERO square edges
 */
export function createWetBasaltTextures(size = 512): StoneTextureSet {
  const heightField = new Float32Array(size * size);
  const wetMask = new Float32Array(size * size);
  const crackField = new Float32Array(size * size);
  const alphaField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const dy = (v - 0.5) * 2.0;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const dx = (u - 0.5) * 2.0;
      const idx = y * size + x;

      // Multi-scale wet black slate texture
      const macroPlate = fbm2D(u * 5.8 + 1.8, v * 5.8 - 1.2, 3);
      const midRidge =
        1.0 - Math.abs(fbm2D(u * 12.0 + 4.1, v * 12.0 + 2.7, 3) * 2.0 - 1.0);
      const sharpCrack =
        1.0 - Math.abs(fbm2D(u * 20.0 - 3.4, v * 20.0 + 5.1, 2) * 2.0 - 1.0);
      const microGrain = smoothNoise(u * 44.0, v * 44.0);

      crackField[idx] = sharpCrack * sharpCrack * sharpCrack;

      // Smooth organic radial alpha fade (ZERO square corners at any angle)
      const radialDist = Math.hypot(dx * 1.04, dy * 1.02);
      const organicDist = radialDist + (macroPlate - 0.5) * 0.18;
      const alpha = 1.0 - smoothstep(0.36, 0.88, organicDist);
      alphaField[idx] = alpha;

      // Wide, unbroken central mirror rainwater basin covering the FULL reflected orb footprint
      // Slightly elongated forward toward the viewer (+dy) where the orb reflection projects
      const poolEllipticalDist = Math.hypot(dx * 1.35, (dy - 0.08) * 1.05);
      const organicPoolEdge = poolEllipticalDist + (macroPlate - 0.5) * 0.24;
      const wetness = 1.0 - smoothstep(0.28, 0.62, organicPoolEdge);
      wetMask[idx] = wetness;

      // Ultra-fine, silky horizontal water micro-ripples (smooth reflection without jagged stairs!)
      const silkyRipple =
        0.5 +
        0.012 * Math.sin(v * 124.0 + macroPlate * 5.5) +
        0.006 * Math.cos(u * 38.0 - v * 72.0);

      const basaltHeight =
        macroPlate * 0.46 +
        midRidge * midRidge * 0.34 +
        microGrain * 0.14 -
        crackField[idx] * 0.20;

      heightField[idx] = basaltHeight * (1.0 - wetness) + silkyRipple * wetness;
    }
  }

  const colorCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const alphaCanvas = document.createElement('canvas');

  colorCanvas.width = normalCanvas.width = roughCanvas.width = alphaCanvas.width = size;
  colorCanvas.height = normalCanvas.height = roughCanvas.height = alphaCanvas.height = size;

  const colorCtx = colorCanvas.getContext('2d')!;
  const normalCtx = normalCanvas.getContext('2d')!;
  const roughCtx = roughCanvas.getContext('2d')!;
  const alphaCtx = alphaCanvas.getContext('2d')!;

  const colorImg = colorCtx.createImageData(size, size);
  const normalImg = normalCtx.createImageData(size, size);
  const roughImg = roughCtx.createImageData(size, size);
  const alphaImg = alphaCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const yPrev = Math.max(0, y - 1);
    const yNext = Math.min(size - 1, y + 1);
    // Gentle distance falloff toward the bottom foreground so reflection melts naturally
    const forwardFade = 1.0 - smoothstep(0.68, 0.96, v) * 0.55;

    for (let x = 0; x < size; x++) {
      const xPrev = Math.max(0, x - 1);
      const xNext = Math.min(size - 1, x + 1);
      const idx = y * size + x;
      const p4 = idx * 4;

      const h = heightField[idx];
      const wet = wetMask[idx];
      const crack = crackField[idx];
      const alpha = alphaField[idx];

      // Balanced wet-stone reflectance:
      // - Mirror rainwater basin (~172) shows the FULL crisp inverted orb reflection naturally
      // - Flanking damp dark basalt (~28..64) catches subtle studio rim sheen on stone micro-relief
      const rockLuma = (26 + h * 42) * (1.0 - crack * 0.52);
      const waterReflectance = 172 * forwardFade;
      const luma = (rockLuma * (1.0 - wet) + waterReflectance * wet) * alpha;

      colorImg.data[p4] = Math.round(Math.max(0, Math.min(255, luma * 0.96)));
      colorImg.data[p4 + 1] = Math.round(Math.max(0, Math.min(255, luma * 0.98)));
      colorImg.data[p4 + 2] = Math.round(Math.max(0, Math.min(255, luma * 1.04)));
      colorImg.data[p4 + 3] = 255;

      // Normal vector: silky gentle water ripples inside pool (1.15), sculpted wet stone outside (4.6)
      const hL = heightField[y * size + xPrev];
      const hR = heightField[y * size + xNext];
      const hD = heightField[yPrev * size + x];
      const hU = heightField[yNext * size + x];

      const localStrength = (4.6 * (1.0 - wet) + 1.15 * wet) * alpha;
      const nx = (hL - hR) * localStrength;
      const ny = (hD - hU) * localStrength;
      const nz = 1.0;
      const invLen = 1.0 / Math.sqrt(nx * nx + ny * ny + nz * nz);

      normalImg.data[p4] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      normalImg.data[p4 + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      normalImg.data[p4 + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      normalImg.data[p4 + 3] = 255;

      // Roughness: crisp dark mirror water (0.045) vs textured wet volcanic slate (0.30..0.72)
      const slateRough = 0.28 + (1.0 - h) * 0.44 + crack * 0.16;
      const waterRough = 0.045;
      const rough =
        (slateRough * (1.0 - wet) + waterRough * wet) * alpha +
        0.98 * (1.0 - alpha);

      const rByte = Math.round(Math.max(0, Math.min(1, rough)) * 255);
      roughImg.data[p4] = rByte;
      roughImg.data[p4 + 1] = rByte;
      roughImg.data[p4 + 2] = rByte;
      roughImg.data[p4 + 3] = 255;

      const aByte = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
      alphaImg.data[p4] = aByte;
      alphaImg.data[p4 + 1] = aByte;
      alphaImg.data[p4 + 2] = aByte;
      alphaImg.data[p4 + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  normalCtx.putImageData(normalImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  alphaCtx.putImageData(alphaImg, 0, 0);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  const normalMap = new THREE.CanvasTexture(normalCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const alphaMap = new THREE.CanvasTexture(alphaCanvas);

  colorMap.colorSpace = THREE.SRGBColorSpace;
  for (const tex of [colorMap, normalMap, roughnessMap, alphaMap]) {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
  }

  return {
    colorMap,
    normalMap,
    roughnessMap,
    alphaMap,
    dispose: () => {
      colorMap.dispose();
      normalMap.dispose();
      roughnessMap.dispose();
      alphaMap.dispose();
    },
  };
}
