export const orbVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uImmersion;
  uniform vec3 uModeWeights; // x = PEARL, y = CHROME (liquid mercury), z = PRISM (12-flute crystal)
  uniform float uPulseEnergy;
  uniform float uPulsePhase;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;
  varying float vDisplacement;
  varying float vPulseBand;

  // Unified 3-morphology sculptural displacement function (early-branched for 60 FPS)
  float calcDisplacement(vec3 dir, float t, vec3 w, float damp, float pulseE, float pulseP) {
    float d = 0.0;

    if (w.x > 0.002) {
      d += sin(dir.x * 2.8 + t * 0.35) * cos(dir.y * 2.4 - t * 0.28) * sin(dir.z * 2.8 + t * 0.25) *
        0.003 * w.x;
    }

    if (w.y > 0.002) {
      float m1 = sin(dir.x * 3.1 + t * 1.05) * cos(dir.y * 2.7 - t * 0.85);
      float m2 = sin(dir.z * 3.5 - dir.x * 2.3 + t * 0.78) * 0.56;
      float m3 = cos((dir.y + dir.z) * 4.3 + t * 1.25) * 0.26;
      d += (m1 + m2 + m3) * 0.086 * w.y;
    }

    if (w.z > 0.002) {
      float az = atan(dir.z, dir.x);
      float poleMask = clamp(1.0 - dir.y * dir.y, 0.0, 1.0);
      float helix = az * 8.0 + dir.y * 4.2 - t * 0.35;
      float smoothFlute = sin(helix) * 0.80 + sin(helix * 2.0 - 0.4) * 0.14;
      d += smoothFlute * 0.064 * poleMask * w.z;
    }

    float pulseDisp = 0.0;
    if (pulseE > 0.003) {
      float wavePos = -1.35 + pulseP * 2.7;
      float band = exp(-pow((dir.y - wavePos) * 3.6, 2.0));
      pulseDisp = sin((dir.y - wavePos) * 14.0) * band * pulseE * 0.036;
    }

    return d * damp + pulseDisp;
  }

  void main() {
    vec3 dir = normalize(position);
    float baseRadius = length(position);
    float t = uTime;
    float damp = 1.0 - uImmersion * 0.85;

    float d0 = calcDisplacement(dir, t, uModeWeights, damp, uPulseEnergy, uPulsePhase);
    vec3 p0 = dir * (baseRadius + d0);

    float morphStrength = clamp(uModeWeights.y + uModeWeights.z + uPulseEnergy * 0.7, 0.0, 1.0);
    vec3 finalNormal = normal;

    // Only compute displaced tangent normals when CHROME, PRISM, or Pulse wave is active
    if (morphStrength > 0.004) {
      vec3 upRef = abs(dir.y) < 0.97 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
      vec3 tangA = normalize(cross(upRef, dir));
      vec3 tangB = normalize(cross(dir, tangA));

      float eps = 0.016;
      vec3 dirA = normalize(dir + tangA * eps);
      vec3 dirB = normalize(dir + tangB * eps);

      float dA = calcDisplacement(dirA, t, uModeWeights, damp, uPulseEnergy, uPulsePhase);
      float dB = calcDisplacement(dirB, t, uModeWeights, damp, uPulseEnergy, uPulsePhase);

      vec3 pA = dirA * (baseRadius + dA);
      vec3 pB = dirB * (baseRadius + dB);

      vec3 displacedNormal = normalize(cross(pA - p0, pB - p0));
      if (dot(displacedNormal, dir) < 0.0) displacedNormal = -displacedNormal;
      finalNormal = normalize(mix(normal, displacedNormal, morphStrength));
    }

    vec4 worldPosition = modelMatrix * vec4(p0, 1.0);
    vWorldPos = worldPosition.xyz;
    vLocalPos = dir;
    vWorldNormal = normalize(mat3(modelMatrix) * finalNormal);
    vViewDir = normalize(cameraPosition - worldPosition.xyz);
    vDisplacement = d0;

    float wavePos = -1.35 + uPulsePhase * 2.7;
    vPulseBand = exp(-pow((dir.y - wavePos) * 4.2, 2.0)) * uPulseEnergy;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const orbFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uImmersion;
  uniform vec3 uModeWeights; // x = PEARL, y = CHROME, z = PRISM

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;
  varying float vDisplacement;
  varying float vPulseBand;

  // Compact 3D Simplex Noise (Ashima / Ian McEwan, MIT License)
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);

    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);

    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;

    i = mod289(i);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));

    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);

    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;

    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  vec3 pearlPalette(float phase) {
    vec3 cCyan     = vec3(0.06, 0.90, 0.96);
    vec3 cEmerald  = vec3(0.09, 0.80, 0.68);
    vec3 cPearl    = vec3(0.96, 0.98, 1.00);
    vec3 cRosePink = vec3(0.98, 0.42, 0.84);
    vec3 cLavender = vec3(0.48, 0.24, 0.98);
    vec3 cCobalt   = vec3(0.20, 0.56, 1.00);

    float t = fract(phase);
    if (t < 0.16) return mix(cCyan, cEmerald, smoothstep(0.0, 0.16, t));
    if (t < 0.31) return mix(cEmerald, cPearl, smoothstep(0.16, 0.31, t));
    if (t < 0.50) return mix(cPearl, cRosePink, smoothstep(0.31, 0.50, t));
    if (t < 0.70) return mix(cRosePink, cLavender, smoothstep(0.50, 0.70, t));
    if (t < 0.86) return mix(cLavender, cCobalt, smoothstep(0.70, 0.86, t));
    return mix(cCobalt, cCyan, smoothstep(0.86, 1.0, t));
  }

  vec3 prismPalette(float phase) {
    vec3 cObsidian = vec3(0.04, 0.03, 0.14);
    vec3 cEmerald  = vec3(0.04, 0.96, 0.76);
    vec3 cSapphire = vec3(0.14, 0.62, 1.00);
    vec3 cViolet   = vec3(0.56, 0.18, 1.00);
    vec3 cMagenta  = vec3(1.00, 0.26, 0.76);

    float t = fract(phase);
    if (t < 0.20) return mix(cObsidian, cEmerald, smoothstep(0.0, 0.20, t));
    if (t < 0.42) return mix(cEmerald, cSapphire, smoothstep(0.20, 0.42, t));
    if (t < 0.64) return mix(cSapphire, cViolet, smoothstep(0.42, 0.64, t));
    if (t < 0.84) return mix(cViolet, cMagenta, smoothstep(0.64, 0.84, t));
    return mix(cMagenta, cObsidian, smoothstep(0.84, 1.0, t));
  }

  vec3 studioSoftboxes(vec3 R) {
    vec3 keyBox   = normalize(vec3(-0.74, 0.60, 0.36));
    vec3 rightRim = normalize(vec3(0.78, 0.22, 0.54));
    vec3 topArc   = normalize(vec3(-0.10, 0.95, 0.28));
    vec3 botFill  = normalize(vec3(0.04, -0.92, 0.38));

    float keyCrescent = smoothstep(0.88, 0.985, dot(R, keyBox));
    float keySheen    = pow(max(dot(R, keyBox), 0.0), 22.0);
    float rightStrip  = smoothstep(0.90, 0.992, dot(R, rightRim));
    float topGlint    = smoothstep(0.92, 0.995, dot(R, topArc));
    float bottomGlow  = pow(max(dot(R, botFill), 0.0), 6.0);

    vec3 env = vec3(0.0);
    env += vec3(1.00, 0.99, 1.00) * (keyCrescent * 2.0 + keySheen * 0.46);
    env += vec3(0.84, 0.94, 1.00) * rightStrip * 1.18;
    env += vec3(0.96, 0.98, 1.00) * topGlint * 0.98;
    env += vec3(0.40, 0.64, 0.92) * bottomGlow * 0.24;
    return env;
  }

  // Dedicated 360-degree dark-studio cyclorama reflection environment for Sphere 02 (CHROME)
  vec3 chromeStudioEnv(vec3 R) {
    float y = R.y;
    float az = atan(R.z, R.x);

    // Architectural studio strip lights reflecting cleanly across molten mercury swells
    float horizonBand = smoothstep(0.08, 0.28, y) * (1.0 - smoothstep(0.28, 0.52, y));
    float upperStrip  = smoothstep(0.58, 0.72, y) * (1.0 - smoothstep(0.72, 0.88, y));
    float lowerGlow   = smoothstep(-0.48, -0.15, y) * (1.0 - smoothstep(-0.15, 0.02, y));
    float sidePanel   = pow(max(0.0, cos(az * 2.0 + 0.9)), 6.0) * smoothstep(-0.2, 0.5, y);
    float keySpot     = smoothstep(0.82, 0.97, dot(R, normalize(vec3(-0.68, 0.58, 0.44))));
    float rimSpot     = smoothstep(0.85, 0.98, dot(R, normalize(vec3(0.76, 0.14, 0.62))));

    vec3 col = vec3(0.025, 0.028, 0.036);
    col += vec3(0.92, 0.95, 1.00) * horizonBand * 1.15;
    col += vec3(0.98, 0.99, 1.00) * upperStrip * 1.45;
    col += vec3(0.32, 0.44, 0.62) * lowerGlow * 0.55;
    col += vec3(0.72, 0.82, 0.96) * sidePanel * 0.85;
    col += vec3(1.00, 1.00, 1.00) * keySpot * 2.1;
    col += vec3(0.82, 0.92, 1.00) * rimSpot * 1.35;
    return col;
  }

  // =========================================================================
  // SPHERE 01 — PEARL: Signature Silky Iridescent Glass (Edition II)
  // =========================================================================
  vec3 shadePearl(vec3 N, vec3 V, float NdotV, float t) {
    vec3 refrA = refract(-V, N, 1.0 / 1.46);
    vec3 refrB = refract(-V, N, 1.0 / 1.68);

    float zoom = mix(1.0, 0.60, uImmersion);
    vec3 pA = (vLocalPos * 1.02 + refrA * 0.44) * zoom;
    vec3 pB = (vLocalPos * 1.24 + refrB * 0.72) * zoom;

    float n1 = snoise(pA * 0.78 + vec3(0.0, t * 0.09, -t * 0.07));
    float n2 = snoise(pA * 0.78 + vec3(3.1, -t * 0.08, t * 0.06));
    float n3 = snoise(pA * 1.52 + vec3(-2.2, 1.7, t * 0.07));
    float n4 = snoise(pB * 0.84 + vec3(1.4, -1.1, -t * 0.06));

    vec3 flow = vec3(n1 * 0.74 + n3 * 0.26, n2 * 0.74 - n3 * 0.26, n4);
    vec3 wA = pA + flow * 0.34;
    vec3 wB = pB + flow.yzx * 0.30;

    float spineA =
      wA.y * 2.95 + wA.x * 2.35 +
      sin(wA.x * 2.35 - wA.y * 1.55 + t * 0.18) * 0.90 +
      flow.x * 1.40;

    float primaryRibbon = smoothstep(0.12, 0.88, 0.5 + 0.5 * sin(spineA * 1.74));
    float silkCrestA = pow(0.5 + 0.5 * sin(spineA * 3.18 + flow.y * 1.05), 3.5);

    float spineB =
      -wB.x * 2.35 + wB.y * 1.95 + wB.z * 1.35 +
      cos(wB.y * 2.0 + t * 0.15) * 0.74 +
      flow.z * 1.12;
    float deepRibbon = smoothstep(0.18, 0.88, 0.5 + 0.5 * sin(spineB * 1.58));
    float silkCrestB = pow(0.5 + 0.5 * sin(spineB * 3.0 - flow.x * 0.9), 4.0);

    float dWave = cos(spineA * 1.74);
    vec3 waveTangent = normalize(vec3(2.35 + cos(wA.x * 2.35) * 0.6, 2.95, 0.65));
    vec3 N_liquid = normalize(N - waveTangent * (dWave * 0.17) + flow * 0.06);

    float angleShift = pow(1.0 - NdotV, 1.38) * 0.56;
    float phaseA = spineA * 0.155 + flow.y * 0.24 + wA.z * 0.10 + angleShift + t * 0.022;
    float phaseB = spineB * 0.145 + flow.x * 0.22 + angleShift * 0.72 + 0.36;

    vec3 iridA = pearlPalette(phaseA);
    vec3 iridB = pearlPalette(phaseB);

    vec3 core = mix(vec3(0.012, 0.016, 0.048), vec3(0.052, 0.042, 0.160), deepRibbon * 0.78);
    core = mix(core, iridB * 0.92, deepRibbon * 0.76);
    core = mix(core, iridA * 1.24, primaryRibbon * 0.90);
    core += mix(iridA, vec3(0.98, 0.99, 1.00), 0.68) * silkCrestA * 0.72;
    core += mix(iridB, vec3(0.95, 0.97, 1.00), 0.52) * silkCrestB * 0.30;

    vec3 L1 = normalize(vec3(-0.64, 0.62, 0.58));
    vec3 L2 = normalize(vec3(0.72, -0.22, 0.66));
    float specFold1 = pow(max(dot(N_liquid, normalize(L1 + V)), 0.0), 58.0);
    float specFold2 = pow(max(dot(N_liquid, normalize(L2 + V)), 0.0), 40.0);

    core *= mix(0.38, 1.18, pow(clamp(dot(N, L1) * 0.5 + 0.5, 0.0, 1.0), 1.35));

    vec3 envOuter  = studioSoftboxes(reflect(-V, N));
    vec3 envLiquid = studioSoftboxes(reflect(-V, N_liquid));

    float fresnelSharp = pow(1.0 - NdotV, 4.5);
    float fresnelMid   = pow(1.0 - NdotV, 2.0);
    vec3 dispEdge = vec3(
      pearlPalette(phaseA + 0.055).r,
      pearlPalette(phaseA).g,
      pearlPalette(phaseA - 0.055).b
    );

    vec3 col = core * 0.96;
    col += vec3(0.98, 0.99, 1.00) * specFold1 * 0.95;
    col += mix(iridA, vec3(0.96, 0.98, 1.00), 0.45) * specFold2 * 0.58;
    col += envLiquid * (0.20 + 0.36 * silkCrestA);
    col += envOuter * (0.28 + fresnelSharp * 1.20);
    col += mix(dispEdge, vec3(0.98, 0.99, 1.00), 0.54) * fresnelSharp * 1.44 * (1.0 - uImmersion * 0.50);
    col += dispEdge * fresnelMid * 0.16;

    if (uImmersion > 0.001) {
      vec3 abstractField = mix(
        vec3(0.028, 0.024, 0.088),
        mix(iridA * 1.12, vec3(0.98, 0.99, 1.00), silkCrestA * 0.44),
        smoothstep(0.08, 0.92, primaryRibbon * 0.72 + deepRibbon * 0.38)
      );
      abstractField += vec3(0.96, 0.98, 1.00) * specFold1 * 0.38;
      col = mix(col, abstractField, uImmersion * 0.58);
    }
    return col;
  }

  // =========================================================================
  // SPHERE 02 — CHROME: Molten Liquid-Mercury Mirror Sculpture
  // =========================================================================
  vec3 shadeChrome(vec3 N, vec3 V, float NdotV) {
    vec3 R = reflect(-V, N);
    vec3 env = chromeStudioEnv(R);

    // Metallic Schlick Fresnel (F0 = 0.82 — true mirror liquid mercury!)
    float fresnel = 0.82 + 0.18 * pow(1.0 - NdotV, 4.0);
    float rim = pow(1.0 - NdotV, 3.6);

    // Sculptural depth darkening in concave mercury valleys
    float cavity = smoothstep(-0.075, 0.055, vDisplacement);
    vec3 baseMetal = env * mix(0.32, 1.18, cavity) * fresnel;

    // Razor-sharp liquid-mercury specular highlights
    vec3 L1 = normalize(vec3(-0.66, 0.64, 0.48));
    vec3 L2 = normalize(vec3(0.76, -0.18, 0.62));
    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 160.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 96.0);

    vec3 col = baseMetal;
    col += vec3(1.00, 1.00, 1.00) * spec1 * 1.85;
    col += vec3(0.78, 0.88, 1.00) * spec2 * 0.95;
    // Crisp platinum-ice grazing rim
    col += vec3(0.86, 0.93, 1.00) * rim * 1.25 * (1.0 - uImmersion * 0.45);
    return col;
  }

  // =========================================================================
  // SPHERE 03 — PRISM: 12-Flute Helical Obsidian Crystal with RGB Dispersion
  // =========================================================================
  vec3 shadePrism(vec3 N, vec3 V, float NdotV, float t) {
    // True chromatic dispersion: separate IOR for R, G, B rays through fluted crystal
    vec3 refrR = refract(-V, N, 1.0 / 1.44);
    vec3 refrG = refract(-V, N, 1.0 / 1.54);
    vec3 refrB = refract(-V, N, 1.0 / 1.66);

    float az = atan(vLocalPos.z, vLocalPos.x);
    float helixPhase = az * 1.9 + vLocalPos.y * 1.8 - t * 0.14;
    float fluteCrest = smoothstep(-0.02, 0.055, vDisplacement);

    // Dispersed internal spectral caustics splitting across every helical rib
    float pR = helixPhase + dot(refrR, vec3(0.6, 0.8, 0.4)) * 0.95 + (1.0 - NdotV) * 0.55;
    float pG = helixPhase + dot(refrG, vec3(0.6, 0.8, 0.4)) * 0.95 + (1.0 - NdotV) * 0.55;
    float pB = helixPhase + dot(refrB, vec3(0.6, 0.8, 0.4)) * 0.95 + (1.0 - NdotV) * 0.55;

    vec3 dispersed = vec3(
      prismPalette(pR).r,
      prismPalette(pG + 0.05).g,
      prismPalette(pB + 0.10).b
    );

    // Deep volcanic obsidian glass cavity contrasted with jewel-dispersed crystal ribs
    vec3 obsidian = vec3(0.008, 0.006, 0.026);
    float rimCatch = pow(1.0 - NdotV, 1.6);
    vec3 core = mix(obsidian, dispersed * 1.15, 0.14 + fluteCrest * 0.52 + rimCatch * 0.35);

    // Sharp diamond-like specular glints tracing the smooth helical crystal flutes
    vec3 L1 = normalize(vec3(-0.62, 0.66, 0.50));
    vec3 L2 = normalize(vec3(0.74, -0.22, 0.64));
    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 170.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 96.0);

    vec3 envR = studioSoftboxes(reflect(-V, N));
    float fresnel = pow(1.0 - NdotV, 3.6);

    vec3 col = core;
    col += vec3(1.00, 0.99, 1.00) * spec1 * 2.25;
    col += mix(dispersed, vec3(0.92, 0.98, 1.00), 0.45) * spec2 * 1.05;
    col += envR * (0.28 + fresnel * 1.18);
    col += mix(dispersed, vec3(0.94, 0.98, 1.00), 0.32) * fresnel * 1.55 * (1.0 - uImmersion * 0.48);
    return col;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    float NdotV = clamp(dot(N, V), 0.0, 1.0);
    float t = uTime * 0.64;

    // Evaluate only active optical models (zero wasted ALU when settled on 1 sphere!)
    vec3 finalColor = vec3(0.0);
    if (uModeWeights.x > 0.004) {
      finalColor += shadePearl(N, V, NdotV, t) * uModeWeights.x;
    }
    if (uModeWeights.y > 0.004) {
      finalColor += shadeChrome(N, V, NdotV) * uModeWeights.y;
    }
    if (uModeWeights.z > 0.004) {
      finalColor += shadePrism(N, V, NdotV, t) * uModeWeights.z;
    }

    // Luminous optical sweep wave during sphere morph or explicit Pulse trigger
    if (vPulseBand > 0.002) {
      vec3 pulseTint =
        vec3(0.84, 0.96, 1.00) * uModeWeights.x +
        vec3(1.00, 1.00, 1.00) * uModeWeights.y +
        vec3(0.74, 0.98, 0.92) * uModeWeights.z;
      float pulseRim = 0.35 + pow(1.0 - NdotV, 2.2) * 1.4;
      finalColor += pulseTint * vPulseBand * pulseRim * 0.92;
    }

    // Filmic ACES curve
    finalColor = (finalColor * (2.51 * finalColor + 0.03)) / (finalColor * (2.43 * finalColor + 0.59) + 0.14);
    finalColor = pow(max(finalColor, vec3(0.0)), vec3(0.96));

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

// Layer B — Concentric Outer Crystal Meniscus Shell (visible on PEARL & PRISM, retracts on CHROME)
export const crystalShellVertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const crystalShellFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uImmersion;
  uniform vec3 uModeWeights;

  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewDir);
    float ndv = clamp(dot(N, V), 0.0, 1.0);

    float rim = pow(1.0 - ndv, 6.2);
    float outerSweep = smoothstep(0.68, 0.98, dot(reflect(-V, N), normalize(vec3(-0.70, 0.64, 0.32))));

    float angle = atan(N.y, N.x) + uTime * 0.18;
    vec3 pearlTint = vec3(0.75 + 0.25 * sin(angle), 0.88 + 0.12 * cos(angle * 1.4), 1.0);
    vec3 prismTint = vec3(0.55 + 0.45 * sin(angle * 2.4), 0.62 + 0.38 * cos(angle * 2.0), 1.0);

    vec3 tint = pearlTint * uModeWeights.x + prismTint * uModeWeights.z;
    // Smoothly retract outer glass shell when morphed into molten Chrome sculpture
    float shellPresence = clamp(uModeWeights.x + uModeWeights.z * 0.85, 0.0, 1.0);
    float visibility = (1.0 - uImmersion * 0.92) * shellPresence;

    vec3 col = tint * rim * 0.72 + vec3(0.98, 0.99, 1.0) * outerSweep * 0.52;
    float alpha = clamp((rim * 0.55 + outerSweep * 0.40) * visibility, 0.0, 0.85);

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

// Layer C — Breathing Concentric Rainwater Caustic Rings + Pulse Shockwave on Water Pool
export const causticVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const causticFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uModeWeights;
  uniform float uPulseEnergy;
  uniform float uPulsePhase;

  varying vec2 vUv;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r > 1.0) discard;

    float coreGlow = exp(-r * r * 5.2) * 0.42;
    float ringWave = 0.5 + 0.5 * sin(r * 18.0 - uTime * 1.35);
    float ripples = pow(ringWave, 5.0) * smoothstep(0.95, 0.18, r) * smoothstep(0.08, 0.32, r) * 0.22;

    // Expanding optical water-shockwave ring on Pulse or Sphere Switch
    float shockRing = exp(-pow((r - uPulsePhase * 1.05) * 14.0, 2.0)) * uPulseEnergy * 0.68;

    vec3 pearlCol  = mix(vec3(0.52, 0.88, 0.98), vec3(0.84, 0.58, 0.98), r);
    vec3 chromeCol = vec3(0.86, 0.92, 1.00);
    vec3 prismCol  = mix(vec3(0.20, 0.94, 0.78), vec3(0.76, 0.34, 1.00), r);

    vec3 col =
      pearlCol * uModeWeights.x +
      chromeCol * uModeWeights.y +
      prismCol * uModeWeights.z;

    float alpha = (coreGlow + ripples + shockRing) * (1.0 - smoothstep(0.68, 1.0, r)) * uOpacity;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;
