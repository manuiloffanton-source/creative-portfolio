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
      0.0025 * (1.0 - uImmersion * 0.8);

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

  // Palette 01: Crisp Pearl Glass & Liquid Chrome (Cyan, Emerald, Pearl White, Rose-Pink, Electric Lavender)
  vec3 pearlPalette(float phase) {
    vec3 cCyan     = vec3(0.02, 0.90, 0.96);
    vec3 cEmerald  = vec3(0.04, 0.82, 0.68);
    vec3 cPearl    = vec3(0.96, 0.98, 1.00);
    vec3 cRosePink = vec3(0.99, 0.34, 0.80);
    vec3 cLavender = vec3(0.46, 0.20, 0.98);
    vec3 cCobalt   = vec3(0.14, 0.52, 1.00);

    float t = fract(phase);
    if (t < 0.16) return mix(cCyan, cEmerald, smoothstep(0.0, 0.16, t));
    if (t < 0.30) return mix(cEmerald, cPearl, smoothstep(0.16, 0.30, t));
    if (t < 0.50) return mix(cPearl, cRosePink, smoothstep(0.30, 0.50, t));
    if (t < 0.70) return mix(cRosePink, cLavender, smoothstep(0.50, 0.70, t));
    if (t < 0.86) return mix(cLavender, cCobalt, smoothstep(0.70, 0.86, t));
    return mix(cCobalt, cCyan, smoothstep(0.86, 1.0, t));
  }

  // Palette 02: Hyper-Contrast Liquid Mercury / Chrome
  vec3 chromePalette(float phase) {
    vec3 cObsidian = vec3(0.06, 0.07, 0.10);
    vec3 cSilver   = vec3(0.80, 0.84, 0.91);
    vec3 cPlatinum = vec3(0.98, 0.99, 1.00);
    vec3 cIce      = vec3(0.54, 0.78, 0.98);
    vec3 cSteel    = vec3(0.36, 0.40, 0.48);

    float t = fract(phase);
    if (t < 0.24) return mix(cObsidian, cSilver, smoothstep(0.0, 0.24, t));
    if (t < 0.46) return mix(cSilver, cPlatinum, smoothstep(0.24, 0.46, t));
    if (t < 0.68) return mix(cPlatinum, cIce, smoothstep(0.46, 0.68, t));
    if (t < 0.86) return mix(cIce, cSteel, smoothstep(0.68, 0.86, t));
    return mix(cSteel, cObsidian, smoothstep(0.86, 1.0, t));
  }

  // Palette 03: Obsidian Spectral Prism
  vec3 prismPalette(float phase) {
    vec3 cObsidian = vec3(0.03, 0.02, 0.10);
    vec3 cEmerald  = vec3(0.02, 0.96, 0.74);
    vec3 cMagenta  = vec3(1.00, 0.22, 0.72);
    vec3 cViolet   = vec3(0.50, 0.14, 1.00);
    vec3 cSapphire = vec3(0.10, 0.62, 1.00);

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

  // Razor-sharp studio softbox panels (high-definition glass reflections, zero milky wash)
  vec3 studioSoftboxes(vec3 R) {
    vec3 keyBox   = normalize(vec3(-0.72, 0.62, 0.34));
    vec3 rightRim = normalize(vec3(0.78, 0.24, 0.54));
    vec3 topArc   = normalize(vec3(-0.10, 0.95, 0.26));
    vec3 botFill  = normalize(vec3(0.06, -0.90, 0.42));

    // Tight, crisp specular edges like real studio LED strip softboxes on crystal glass
    float keyCrescent = smoothstep(0.935, 0.988, dot(R, keyBox));
    float keyHalo     = pow(max(dot(R, keyBox), 0.0), 42.0);
    float rightStrip  = smoothstep(0.945, 0.994, dot(R, rightRim));
    float topGlint    = smoothstep(0.955, 0.996, dot(R, topArc));
    float bottomGlow  = pow(max(dot(R, botFill), 0.0), 10.0);

    float chromeBoost = 1.0 + uModeWeights.y * 0.45;

    vec3 env = vec3(0.0);
    env += vec3(1.00, 0.99, 1.00) * (keyCrescent * 2.4 + keyHalo * 0.42) * chromeBoost;
    env += vec3(0.82, 0.95, 1.00) * rightStrip * 1.45 * chromeBoost;
    env += vec3(0.97, 0.99, 1.00) * topGlint * 1.15;
    env += vec3(0.36, 0.64, 0.96) * bottomGlow * 0.24;
    return env;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    float NdotV = clamp(dot(N, V), 0.0, 1.0);

    float t = uTime * 0.58;

    // 1. Crisp dual-depth crystal glass refraction (IOR 1.48 / 1.72)
    vec3 refrA = refract(-V, N, 1.0 / 1.48);
    vec3 refrB = refract(-V, N, 1.0 / 1.72);

    float zoom = mix(1.0, 0.62, uImmersion);
    vec3 pA = (vLocalPos * 1.06 + refrA * 0.46) * zoom;
    vec3 pB = (vLocalPos * 1.32 + refrB * 0.74) * zoom;

    // 2. Ultra-fast 4-sample 3D Simplex flow (keeps 60 FPS locked at full Retina DPR)
    float n1 = snoise(pA * 0.88 + vec3(0.0, t * 0.08, -t * 0.06));
    float n2 = snoise(pA * 0.88 + vec3(3.1, -t * 0.07, t * 0.05));
    float n3 = snoise(pA * 1.85 + vec3(-2.2, 1.7, t * 0.07));
    float n4 = snoise(pB * 1.05 + vec3(1.4, -1.1, -t * 0.06));

    vec3 flow = vec3(n1 * 0.72 + n3 * 0.28, n2 * 0.72 - n3 * 0.28, n4);
    vec3 wA = pA + flow * 0.30;
    vec3 wB = pB + flow.yzx * 0.28;

    // 3. Sculpted, SHARP diagonal liquid-glass ribbon folds (high micro-contrast, zero milky blur)
    float spineA =
      wA.y * 3.15 +
      wA.x * 2.45 +
      sin(wA.x * 2.5 - wA.y * 1.65 + t * 0.16) * 0.88 +
      flow.x * 1.32;

    float sinA = sin(spineA * 1.95);
    // Tight crisp fold transition instead of soft wide blur
    float primaryRibbon = smoothstep(-0.18, 0.68, sinA);

    // Crisp parallel glassy caustic grooves inside the main diagonal ribbon
    float groove1 = 0.5 + 0.5 * sin(spineA * 4.2 + flow.y * 1.15);
    float groove2 = 0.5 + 0.5 * cos(spineA * 8.4 - flow.z * 0.95);
    float sharpCrest = pow(groove1, 5.5) * 0.95 + pow(groove2, 10.0) * 0.45;
    // Deep crisp valley separating overlapping liquid-glass ribbons
    float darkCrease = smoothstep(0.45, -0.72, sin(spineA * 1.95 + 0.65));

    // Secondary deep crossing optical glass stream
    float spineB =
      -wB.x * 2.55 +
      wB.y * 2.10 +
      wB.z * 1.45 +
      cos(wB.y * 2.2 + t * 0.14) * 0.76 +
      flow.z * 1.10;
    float sinB = sin(spineB * 1.85);
    float deepRibbon = smoothstep(-0.10, 0.74, sinB);
    float deepGroove = pow(0.5 + 0.5 * sin(spineB * 4.0 - flow.x * 0.95), 6.0);

    // 4. High-definition multi-harmonic analytical liquid-chrome normal (razor-sharp speculars!)
    float dWaveA = cos(spineA * 1.95) * 0.22 + cos(spineA * 4.2 + flow.y * 1.15) * 0.095;
    float dWaveB = cos(spineB * 1.85) * 0.085;
    vec3 tangA = normalize(vec3(2.45 + cos(wA.x * 2.5) * 0.65, 3.15, 0.60));
    vec3 tangB = normalize(vec3(-2.55, 2.10, 1.45));
    vec3 N_liquid = normalize(N - tangA * dWaveA - tangB * dWaveB + flow * 0.045);

    // 5. Physical thin-film interference phase
    float angleShift = pow(1.0 - NdotV, 1.45) * (0.62 + uModeWeights.z * 0.28);
    float phaseA = spineA * 0.165 + flow.y * 0.22 + wA.z * 0.10 + angleShift + t * 0.02;
    float phaseB = spineB * 0.155 + flow.x * 0.20 + angleShift * 0.75 + 0.36;

    vec3 iridA = sampleOpticalSpectrum(phaseA);
    vec3 iridB = sampleOpticalSpectrum(phaseB);

    // 6. Sculptural obsidian optical depth vs vivid razor-sharp chrome-glass ribbons
    vec3 cavityDark =
      vec3(0.008, 0.011, 0.036) * uModeWeights.x +
      vec3(0.008, 0.010, 0.014) * uModeWeights.y +
      vec3(0.006, 0.004, 0.020) * uModeWeights.z;
    vec3 cavityMid =
      vec3(0.038, 0.032, 0.135) * uModeWeights.x +
      vec3(0.062, 0.068, 0.082) * uModeWeights.y +
      vec3(0.034, 0.014, 0.115) * uModeWeights.z;

    vec3 core = mix(cavityDark, cavityMid, deepRibbon * 0.80);
    core = mix(core, iridB * 0.94, deepRibbon * 0.80);
    // Deep crisp sculptural shadow crease before primary ribbon
    core *= (1.0 - darkCrease * 0.58);
    core = mix(core, iridA * 1.25, primaryRibbon * 0.92);
    // Crisp specular glass caustic threads along folds
    core += mix(iridA, vec3(0.99, 0.99, 1.00), 0.72) * sharpCrest * 0.78;
    core += mix(iridB, vec3(0.96, 0.98, 1.00), 0.55) * deepGroove * 0.34;

    // 7. Ultra-crisp Blinn-Phong specular streaks along the sculpted glass folds
    vec3 L1 = normalize(vec3(-0.62, 0.64, 0.54));
    vec3 L2 = normalize(vec3(0.74, -0.20, 0.64));
    vec3 L3 = normalize(vec3(0.10, 0.88, 0.46));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    vec3 H3 = normalize(L3 + V);

    // Tight high-exponent specular peaks = razor-sharp CGI optical gloss!
    float specRazor1 = pow(max(dot(N_liquid, H1), 0.0), 170.0);
    float specBroad1 = pow(max(dot(N_liquid, H1), 0.0), 34.0);
    float specRazor2 = pow(max(dot(N_liquid, H2), 0.0), 120.0);
    float specTop    = pow(max(dot(N_liquid, H3), 0.0), 140.0);

    float shade = mix(0.32, 1.20, pow(clamp(dot(N, L1) * 0.5 + 0.5, 0.0, 1.0), 1.45));
    core *= shade;

    // 8. Outer crystal reflections & crisp Fresnel contour
    vec3 R_outer  = reflect(-V, N);
    vec3 R_liquid = reflect(-V, N_liquid);

    vec3 envOuter  = studioSoftboxes(R_outer);
    vec3 envLiquid = studioSoftboxes(R_liquid);

    float fresnelRazor = pow(1.0 - NdotV, 5.2);
    float fresnelMid   = pow(1.0 - NdotV, 2.2);

    float dispDelta = 0.06 + uModeWeights.z * 0.055 - uModeWeights.y * 0.04;
    vec3 dispEdge = vec3(
      sampleOpticalSpectrum(phaseA + dispDelta).r,
      sampleOpticalSpectrum(phaseA).g,
      sampleOpticalSpectrum(phaseA - dispDelta).b
    );

    vec3 finalColor = core;
    // Razor-sharp liquid-glass highlights curving across the ribbons
    finalColor += vec3(1.00, 1.00, 1.00) * (specRazor1 * 1.45 + specBroad1 * 0.36) * (1.0 + uModeWeights.y * 0.35);
    finalColor += mix(iridA, vec3(0.98, 0.99, 1.00), 0.50) * specRazor2 * 0.88;
    finalColor += vec3(0.95, 0.98, 1.00) * specTop * 0.62;
    // Crisp studio softbox reflections
    finalColor += envLiquid * (0.22 + 0.40 * sharpCrest);
    finalColor += envOuter * (0.30 + fresnelRazor * 1.35);
    // Razor-crisp pearl-crystal silhouette edge
    vec3 pearlRim = mix(dispEdge, vec3(0.99, 0.99, 1.00), 0.58 + uModeWeights.y * 0.32);
    finalColor += pearlRim * fresnelRazor * 1.55 * (1.0 - uImmersion * 0.52);
    finalColor += dispEdge * fresnelMid * 0.14;

    // 9. State 03 Immersion morph
    if (uImmersion > 0.001) {
      vec3 abstractField = mix(
        cavityMid * 0.48,
        mix(iridA * 1.15, vec3(0.99, 0.99, 1.00), sharpCrest * 0.48),
        smoothstep(0.06, 0.92, primaryRibbon * 0.72 + deepRibbon * 0.38)
      );
      abstractField += vec3(0.98, 0.99, 1.00) * specRazor1 * 0.55;
      finalColor = mix(finalColor, abstractField, uImmersion * 0.58);
    }

    // ACES filmic tone mapping preserving crisp jewel contrast & clean specular roll-off
    finalColor = (finalColor * (2.55 * finalColor + 0.02)) / (finalColor * (2.42 * finalColor + 0.56) + 0.12);
    finalColor = pow(max(finalColor, vec3(0.0)), vec3(0.98));

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

// Layer B — Razor-Sharp Outer Crystal Meniscus Shell (zero milky halo)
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

    // Hairline crystal edge specular (tight exponent = sharp glass, zero blur)
    float rim = pow(1.0 - ndv, 9.0);
    float outerSweep = smoothstep(0.92, 0.992, dot(reflect(-V, N), normalize(vec3(-0.70, 0.64, 0.32))));

    float angle = atan(N.y, N.x) + uTime * 0.16;
    vec3 pearlTint  = vec3(0.78 + 0.22 * sin(angle), 0.90 + 0.10 * cos(angle * 1.4), 1.0);
    vec3 chromeTint = vec3(0.94, 0.96, 1.0);
    vec3 prismTint  = vec3(0.62 + 0.38 * sin(angle * 2.0), 0.58 + 0.42 * cos(angle * 1.8), 1.0);

    vec3 tint =
      pearlTint * uModeWeights.x +
      chromeTint * uModeWeights.y +
      prismTint * uModeWeights.z;

    float visibility = (1.0 - uImmersion * 0.94);
    vec3 col = tint * rim * 0.85 + vec3(1.0) * outerSweep * 0.72;
    float alpha = clamp((rim * 0.62 + outerSweep * 0.55) * visibility, 0.0, 0.9);

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

// Layer C — Subtle Horizontal Optical Water-Glint Sheen directly beneath orb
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
    // Elliptical water contact sheen directly below the lowest point of the orb
    float r = length(vec2(centered.x * 0.85, centered.y * 1.35));
    if (r > 1.0) discard;

    float contactGlow = exp(-r * r * 6.5) * 0.46;
    float microShimmer = 0.88 + 0.12 * sin(centered.y * 28.0 - uTime * 1.2);

    vec3 pearlCol  = mix(vec3(0.82, 0.94, 1.00), vec3(0.76, 0.66, 0.98), r);
    vec3 chromeCol = vec3(0.88, 0.93, 1.00);
    vec3 prismCol  = mix(vec3(0.38, 0.96, 0.84), vec3(0.78, 0.42, 1.00), r);

    vec3 col =
      pearlCol * uModeWeights.x +
      chromeCol * uModeWeights.y +
      prismCol * uModeWeights.z;

    float alpha = contactGlow * microShimmer * (1.0 - smoothstep(0.65, 1.0, r)) * uOpacity;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;
