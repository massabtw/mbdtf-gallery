export const stageBackdropVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const stageBackdropFragmentShader = /* glsl */ `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uRoomProgress; // 0..4 rooms, 5 = coda
  uniform float uBass;
  uniform float uMid;
  uniform float uTreble;
  uniform float uEnergy;
  uniform float uMelt;
  uniform float uFlash;

  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.03;
      a *= 0.5;
    }
    return v;
  }

  // Soft rising gold-leaf embers / sparks
  float embers(vec2 uv, float speed, float density, float size) {
    vec2 st = uv * density;
    st.y -= uTime * speed;
    st.x += sin(st.y * 0.55 + uTime * 0.4) * 0.35;
    vec2 id = floor(st);
    vec2 f = fract(st) - 0.5;
    float n = hash21(id);
    if (n < 0.72) return 0.0;
    vec2 offset = vec2(fract(n * 17.3) - 0.5, fract(n * 43.1) - 0.5) * 0.56;
    float d = length(f - offset);
    float twinkle = 0.5 + 0.5 * sin(uTime * (2.5 + n * 4.5) + n * 20.0);
    return smoothstep(size, 0.0, d) * twinkle;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (vUv - 0.5) * aspect;
    float dist = length(p);

    // Smooth room blending masks:
    // 0..3 = baroque crimson/gold, 4 = B&W rupture + phoenix fire, 5 = pure black coda
    float bwMix = smoothstep(3.35, 4.0, uRoomProgress) * (1.0 - smoothstep(4.25, 4.9, uRoomProgress));
    float codaMix = smoothstep(4.35, 5.0, uRoomProgress);
    float crimsonMix = max(0.0, 1.0 - bwMix - codaMix);

    // Flowing baroque velvet smoke
    float slowT = uTime * (0.09 + uEnergy * 0.05);
    vec2 q = p * (1.45 - uMelt * 0.38);
    float n1 = fbm(q + vec2(slowT, -slowT * 0.55));
    float n2 = fbm(q * 1.9 - vec2(slowT * 0.7, n1 * 1.6));
    float silk = smoothstep(0.18, 0.92, n2);

    // Crimson & gold palette (Salas I-IV)
    vec3 voidBlack = vec3(0.02, 0.015, 0.015);
    vec3 crimsonDeep = vec3(0.24, 0.022, 0.032);
    vec3 crimsonVelvet = vec3(0.46, 0.042, 0.064);
    vec3 antiqueGold = vec3(0.83, 0.68, 0.22);
    vec3 emberOrange = vec3(0.95, 0.42, 0.12);

    // Warm golden haze glow modulated subtly per room (Room IV richest gold)
    float room4Gold = exp(-pow(uRoomProgress - 3.0, 2.0) * 1.6);
    vec3 baroqueCol = mix(voidBlack, crimsonDeep, silk * 0.95);
    baroqueCol += crimsonVelvet * pow(silk, 2.4) * (0.42 + uBass * 0.45);
    baroqueCol += antiqueGold * pow(max(0.0, 1.0 - dist * 0.95), 2.8) * (0.055 + room4Gold * 0.08 + uBass * 0.075 + uMelt * 0.12);

    // Subtle diagonal baroque shaft of gold light
    float shaft = exp(-pow((p.x + p.y * 0.52) * 3.1, 2.0)) * silk;
    baroqueCol += antiqueGold * shaft * (0.03 + uMid * 0.06 + uMelt * 0.08);

    // Architectural B&W palette (Sala V)
    vec3 bwCol = mix(vec3(0.014), vec3(0.11), pow(silk, 2.0));
    bwCol += vec3(0.88, 0.88, 0.90) * pow(max(0.0, 1.0 - dist * 1.15), 3.4) * (0.06 + uBass * 0.11);

    // Absolute black Coda palette with reactive gold horizon
    float horizon = exp(-pow((vUv.y - 0.5) * 8.5, 2.0)) * (1.0 - smoothstep(0.1, 0.95, abs(vUv.x - 0.5) * 1.4));
    vec3 codaCol = vec3(0.0) + antiqueGold * horizon * (0.03 + uBass * 0.12 + uEnergy * 0.06);

    vec3 col = baroqueCol * crimsonMix + bwCol * bwMix + codaCol * codaMix;

    // Gold leaf dust / embers rising with audio treble & bass
    float e1 = embers(p, 0.35, 9.0, 0.075);
    float e2 = embers(p + vec2(3.7, 1.9), 0.62, 16.0, 0.055);
    float emberBoost = (0.45 + uTreble * 0.9 + uBass * 0.55);
    vec3 sparkCol = mix(antiqueGold, emberOrange, bwMix * 0.85);
    col += sparkCol * (e1 * 0.42 + e2 * 0.24) * emberBoost * (1.0 - codaMix * 0.65);

    // Controlled golden shockwave flash (Room III Power bass peaks / Coda 808 pad)
    float ringDist = abs(dist - (0.08 + (1.0 - uFlash) * 0.95));
    float ring = exp(-ringDist * 18.0) * uFlash;
    col += mix(antiqueGold, vec3(1.0, 0.94, 0.72), 0.4) * (ring * 0.35 + uFlash * 0.09);

    // Deep museum vignette
    float vignette = smoothstep(1.28, 0.32, dist);
    col *= mix(0.28, 1.0, vignette);

    // Continuous 35mm organic film grain
    float grain = (hash21(gl_FragCoord.xy + fract(uTime * 23.13) * 512.0) - 0.5) * 0.034;
    col += grain;

    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }
`;
