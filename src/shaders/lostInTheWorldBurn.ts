import { GLSL_COMMON_HELPERS } from "./common";

export const lostInTheWorldBurnFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // Brutalist high-contrast B&W silhouettes
  uniform sampler2D uVideoB; // Nocturnal crimson-orange phoenix fire
  uniform sampler2D uTrailTex; // Persistent cumulative celluloid burn mask (B = burn)
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uHasDropped;
  uniform float uDropPulse;
  uniform float uMediaAspectA;
  uniform float uMediaAspectB;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  // Soft-knee highlight tone-mapper so flames never clip to pure washed-out white
  vec3 softClampFire(vec3 c) {
    vec3 mapped = c / (vec3(1.0) + c * 0.32);
    return min(mapped, vec3(0.92));
  }

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 uvA = coverUv(vUv, uMediaAspectA, screenAspect);
    vec2 uvB = coverUv(vUv, uMediaAspectB, screenAspect);

    // Brutalist high-contrast B&W upper celluloid layer
    vec3 bwRaw = texture2D(uVideoA, uvA).rgb;
    float lum = dot(bwRaw, vec3(0.299, 0.587, 0.114));
    float bwContrast = smoothstep(0.08, 0.92, lum);
    vec3 layerBW = vec3(bwContrast) * (0.92 + uBass * 0.08);

    // Tone-mapped nocturnal crimson-orange phoenix fire lower layer
    vec3 rawFire = texture2D(uVideoB, uvB).rgb * vec3(1.08, 0.90, 0.80);
    vec3 layerFire = softClampFire(rawFire);

    // Organic jagged celluloid burn frontier driven by persistent brush mask + noise + drum bass
    float rawMask = texture2D(uTrailTex, vUv).b;
    float n = fbm2D(vUv * 6.8 + vec2(uTime * 0.12, -uTime * 0.18));
    float bassExpand = uBass * uHasDropped * 0.11;
    float burnField = rawMask * 1.18 + (n - 0.38) * 0.36 * smoothstep(0.03, 0.25, rawMask) + bassExpand * smoothstep(0.05, 0.35, rawMask);

    float fireReveal = smoothstep(0.46, 0.62, burnField);
    float charRim = smoothstep(0.28, 0.48, burnField) * (1.0 - fireReveal);
    float emberGlow = exp(-pow((burnField - 0.49) * 14.0, 2.0)) * smoothstep(0.02, 0.12, rawMask);

    vec3 emberCol = mix(vec3(0.86, 0.20, 0.04), vec3(0.96, 0.68, 0.22), n);
    vec3 col = mix(layerBW, layerBW * 0.12, charRim * 0.9);
    col = mix(col, layerFire, fireReveal);
    col = softClampFire(col + emberCol * emberGlow * (0.95 + uBass * 0.35));

    // Controlled crimson flash on tribal drum slam
    col = min(col + vec3(0.72, 0.24, 0.08) * uDropPulse * 0.24, vec3(0.92));

    float vig = softVignette(vUv, 0.3, 0.98);
    col *= mix(0.48, 1.02, vig);
    col += filmGrain35mm(gl_FragCoord.xy, uTime) * 0.9;

    gl_FragColor = vec4(clamp(col, 0.0, 0.92), 1.0);
  }
`;
