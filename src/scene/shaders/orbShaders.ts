export const orbVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uImmersion;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;

  void main() {
    float t = uTime * 0.22;
    vec3 p = normalize(position);
    float micro =
      sin(p.x * 2.8 + t) * cos(p.y * 2.4 - t * 0.72) * sin(p.z * 2.8 + t * 0.58) *
      0.003 * (1.0 - uImmersion * 0.78);

    vec3 displaced = position + normal * micro;

    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPosition.xyz;
    vLocalPos = p;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPosition.xyz);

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

  // Palette 01: Signature Pearl Glass (Pearl White, Cyan, Subtle Emerald, Lavender, Rose-Pink)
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

  // Palette 02: Monolithic Liquid Chrome (Silver, Platinum, Ice Mist, Deep Graphite)
  vec3 chromePalette(float phase) {
    vec3 cGraphite = vec3(0.10, 0.12, 0.16);
    vec3 cSilver   = vec3(0.78, 0.82, 0.89);
    vec3 cPlatinum = vec3(0.97, 0.98, 1.00);
    vec3 cIce      = vec3(0.58, 0.78, 0.96);
    vec3 cMercury  = vec3(0.42, 0.46, 0.54);

    float t = fract(phase);
    if (t < 0.24) return mix(cGraphite, cSilver, smoothstep(0.0, 0.24, t));
    if (t < 0.46) return mix(cSilver, cPlatinum, smoothstep(0.24, 0.46, t));
    if (t < 0.68) return mix(cPlatinum, cIce, smoothstep(0.46, 0.68, t));
    if (t < 0.86) return mix(cIce, cMercury, smoothstep(0.68, 0.86, t));
    return mix(cMercury, cGraphite, smoothstep(0.86, 1.0, t));
  }

  // Palette 03: Obsidian Prism Dispersion (Deep Indigo, Vivid Emerald, Electric Violet, Magenta)
  vec3 prismPalette(float phase) {
    vec3 cObsidian = vec3(0.05, 0.04, 0.14);
    vec3 cEmerald  = vec3(0.05, 0.94, 0.74);
    vec3 cMagenta  = vec3(1.00, 0.28, 0.74);
    vec3 cViolet   = vec3(0.52, 0.18, 1.00);
    vec3 cSapphire = vec3(0.14, 0.62, 1.00);

    float t = fract(phase);
    if (t < 0.20) return mix(cObsidian, cEmerald, smoothstep(0.0, 0.20, t));
    if (t < 0.42) return mix(cEmerald, cSapphire, smoothstep(0.20, 0.42, t));
    if (t < 0.64) return mix(cSapphire, cViolet, smoothstep(0.42, 0.64, t));
    if (t < 0.84) return mix(cViolet, cMagenta, smoothstep(0.64, 0.84, t));
    return mix(cMagenta, cObsidian, smoothstep(0.84, 1.0, t));
  }

  vec3 sampleOpticalSpectrum(float phase) {
    return
      pearlPalette(phase) * uModeWeights.x +
      chromePalette(phase) * uModeWeights.y +
      prismPalette(phase) * uModeWeights.z;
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

    float chromeBoost = 1.0 + uModeWeights.y * 0.42;

    vec3 env = vec3(0.0);
    env += vec3(1.00, 0.99, 1.00) * (keyCrescent * 2.0 + keySheen * 0.46) * chromeBoost;
    env += vec3(0.84, 0.94, 1.00) * rightStrip * 1.18 * chromeBoost;
    env += vec3(0.96, 0.98, 1.00) * topGlint * 0.98;
    env += vec3(0.40, 0.64, 0.92) * bottomGlow * 0.24;
    return env;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    float NdotV = clamp(dot(N, V), 0.0, 1.0);

    float t = uTime * 0.64;

    // 1. Dual-depth crystal refraction
    vec3 refrA = refract(-V, N, 1.0 / 1.46);
    vec3 refrB = refract(-V, N, 1.0 / 1.68);

    float zoom = mix(1.0, 0.60, uImmersion);
    vec3 pA = (vLocalPos * 1.02 + refrA * 0.44) * zoom;
    vec3 pB = (vLocalPos * 1.24 + refrB * 0.72) * zoom;

    // 2. Fast 4-sample 3D Simplex flow (zero GPU stutter)
    float n1 = snoise(pA * 0.78 + vec3(0.0, t * 0.09, -t * 0.07));
    float n2 = snoise(pA * 0.78 + vec3(3.1, -t * 0.08, t * 0.06));
    float n3 = snoise(pA * 1.52 + vec3(-2.2, 1.7, t * 0.07));
    float n4 = snoise(pB * 0.84 + vec3(1.4, -1.1, -t * 0.06));

    vec3 flow = vec3(n1 * 0.74 + n3 * 0.26, n2 * 0.74 - n3 * 0.26, n4);
    vec3 wA = pA + flow * 0.34;
    vec3 wB = pB + flow.yzx * 0.30;

    // 3. Sweeping diagonal liquid-silk S-curve folds
    float spineA =
      wA.y * 2.95 +
      wA.x * 2.35 +
      sin(wA.x * 2.35 - wA.y * 1.55 + t * 0.18) * 0.90 +
      flow.x * 1.40;

    float waveA = 0.5 + 0.5 * sin(spineA * 1.74);
    float primaryRibbon = smoothstep(0.12, 0.88, waveA);
    float silkCrestA = pow(0.5 + 0.5 * sin(spineA * 3.18 + flow.y * 1.05), 3.5);

    float spineB =
      -wB.x * 2.35 +
      wB.y * 1.95 +
      wB.z * 1.35 +
      cos(wB.y * 2.0 + t * 0.15) * 0.74 +
      flow.z * 1.12;
    float deepRibbon = smoothstep(0.18, 0.88, 0.5 + 0.5 * sin(spineB * 1.58));
    float silkCrestB = pow(0.5 + 0.5 * sin(spineB * 3.0 - flow.x * 0.9), 4.0);

    // 4. Analytical normal perturbation from silk wave derivative
    float dWave = cos(spineA * 1.74);
    vec3 waveTangent = normalize(vec3(2.35 + cos(wA.x * 2.35) * 0.6, 2.95, 0.65));
    vec3 N_liquid = normalize(N - waveTangent * (dWave * 0.17) + flow * 0.06);

    // 5. Physical thin-film interference phase
    float angleShift = pow(1.0 - NdotV, 1.38) * (0.56 + uModeWeights.z * 0.28);
    float phaseA = spineA * 0.155 + flow.y * 0.24 + wA.z * 0.10 + angleShift + t * 0.022;
    float phaseB = spineB * 0.145 + flow.x * 0.22 + angleShift * 0.72 + 0.36;

    vec3 iridA = sampleOpticalSpectrum(phaseA);
    vec3 iridB = sampleOpticalSpectrum(phaseB);

    // 6. Sculptural deep obsidian optical cavity vs luminous liquid-chrome silk
    vec3 cavityDark =
      vec3(0.012, 0.016, 0.048) * uModeWeights.x +
      vec3(0.012, 0.014, 0.018) * uModeWeights.y +
      vec3(0.008, 0.006, 0.024) * uModeWeights.z;
    vec3 cavityMid =
      vec3(0.052, 0.042, 0.160) * uModeWeights.x +
      vec3(0.075, 0.082, 0.098) * uModeWeights.y +
      vec3(0.042, 0.018, 0.130) * uModeWeights.z;

    vec3 core = mix(cavityDark, cavityMid, deepRibbon * 0.78);
    core = mix(core, iridB * 0.92, deepRibbon * 0.76);
    core = mix(core, iridA * 1.24, primaryRibbon * 0.90);
    core += mix(iridA, vec3(0.98, 0.99, 1.00), 0.68) * silkCrestA * 0.72;
    core += mix(iridB, vec3(0.95, 0.97, 1.00), 0.52) * silkCrestB * 0.30;

    // 7. Crisp Blinn-Phong glossy streaks along silk folds
    vec3 L1 = normalize(vec3(-0.64, 0.62, 0.58));
    vec3 L2 = normalize(vec3(0.72, -0.22, 0.66));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);

    float specFold1 = pow(max(dot(N_liquid, H1), 0.0), 58.0);
    float specFold2 = pow(max(dot(N_liquid, H2), 0.0), 40.0);

    float shade = mix(0.38, 1.18, pow(clamp(dot(N, L1) * 0.5 + 0.5, 0.0, 1.0), 1.35));
    core *= shade;

    // 8. Outer crystal reflections & Fresnel contour
    vec3 R_outer  = reflect(-V, N);
    vec3 R_liquid = reflect(-V, N_liquid);

    vec3 envOuter  = studioSoftboxes(R_outer);
    vec3 envLiquid = studioSoftboxes(R_liquid);

    float fresnelSharp = pow(1.0 - NdotV, 4.5);
    float fresnelMid   = pow(1.0 - NdotV, 2.0);

    float dispDelta = 0.055 + uModeWeights.z * 0.055 - uModeWeights.y * 0.035;
    vec3 dispEdge = vec3(
      sampleOpticalSpectrum(phaseA + dispDelta).r,
      sampleOpticalSpectrum(phaseA).g,
      sampleOpticalSpectrum(phaseA - dispDelta).b
    );

    vec3 finalColor = core * 0.96;
    finalColor += vec3(0.98, 0.99, 1.00) * specFold1 * (0.95 + uModeWeights.y * 0.35);
    finalColor += mix(iridA, vec3(0.96, 0.98, 1.00), 0.45) * specFold2 * 0.58;
    finalColor += envLiquid * (0.20 + 0.36 * silkCrestA);
    finalColor += envOuter * (0.28 + fresnelSharp * 1.20);
    vec3 pearlRim = mix(dispEdge, vec3(0.98, 0.99, 1.00), 0.54 + uModeWeights.y * 0.32);
    finalColor += pearlRim * fresnelSharp * 1.44 * (1.0 - uImmersion * 0.50);
    finalColor += dispEdge * fresnelMid * 0.16;

    // 9. State 03 Immersion morph
    if (uImmersion > 0.001) {
      vec3 abstractField = mix(
        cavityMid * 0.55,
        mix(iridA * 1.12, vec3(0.98, 0.99, 1.00), silkCrestA * 0.44),
        smoothstep(0.08, 0.92, primaryRibbon * 0.72 + deepRibbon * 0.38)
      );
      abstractField += vec3(0.96, 0.98, 1.00) * specFold1 * 0.38;
      finalColor = mix(finalColor, abstractField, uImmersion * 0.58);
    }

    // Filmic ACES curve
    finalColor = (finalColor * (2.51 * finalColor + 0.03)) / (finalColor * (2.43 * finalColor + 0.59) + 0.14);
    finalColor = pow(max(finalColor, vec3(0.0)), vec3(0.96));

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

// Layer B — Concentric Outer Crystal Meniscus Shell (Chromatic Rim & Curved Glass Arc)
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
    float outerSweep = smoothstep(0.65, 0.98, dot(reflect(-V, N), normalize(vec3(-0.70, 0.64, 0.32))));

    float angle = atan(N.y, N.x) + uTime * 0.18;
    vec3 pearlTint  = vec3(0.75 + 0.25 * sin(angle), 0.88 + 0.12 * cos(angle * 1.4), 1.0);
    vec3 chromeTint = vec3(0.92, 0.95, 1.0);
    vec3 prismTint  = vec3(0.65 + 0.35 * sin(angle * 2.0), 0.55 + 0.45 * cos(angle * 1.8), 1.0);

    vec3 tint =
      pearlTint * uModeWeights.x +
      chromeTint * uModeWeights.y +
      prismTint * uModeWeights.z;

    float visibility = (1.0 - uImmersion * 0.92);
    vec3 col = tint * rim * 0.72 + vec3(0.98, 0.99, 1.0) * outerSweep * 0.55;
    float alpha = clamp((rim * 0.55 + outerSweep * 0.42) * visibility, 0.0, 0.85);

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

// Layer C — Breathing Concentric Rainwater Caustic Rings directly beneath the orb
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

  varying vec2 vUv;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r > 1.0) discard;

    float coreGlow = exp(-r * r * 5.2) * 0.42;
    float ringWave = 0.5 + 0.5 * sin(r * 18.0 - uTime * 1.35);
    float ripples = pow(ringWave, 5.0) * smoothstep(0.95, 0.18, r) * smoothstep(0.08, 0.32, r) * 0.22;

    vec3 pearlCol  = mix(vec3(0.52, 0.88, 0.98), vec3(0.84, 0.58, 0.98), r);
    vec3 chromeCol = vec3(0.84, 0.90, 0.98);
    vec3 prismCol  = mix(vec3(0.24, 0.92, 0.78), vec3(0.76, 0.36, 1.00), r);

    vec3 col =
      pearlCol * uModeWeights.x +
      chromeCol * uModeWeights.y +
      prismCol * uModeWeights.z;

    float alpha = (coreGlow + ripples) * (1.0 - smoothstep(0.68, 1.0, r)) * uOpacity;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;
