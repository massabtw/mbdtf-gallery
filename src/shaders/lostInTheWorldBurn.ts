import { GLSL_COMMON_HELPERS } from "./common";

export const lostInTheWorldBurnFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // Brutalist high-contrast B&W silhouettes
  uniform sampler2D uVideoB; // Nocturnal crimson-orange phoenix fire (zero green grass)
  uniform sampler2D uTrailTex; // Persistent cumulative celluloid burn mask (B = burn)
  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uHasDropped; // Pulses burn harder after tribal drum drop
  uniform float uDropPulse;
  uniform float uMediaAspectA;
  uniform float uMediaAspectB;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 uvA = coverUv(vUv, uMediaAspectA, screenAspect);
    vec2 uvB = coverUv(vUv, uMediaAspectB, screenAspect);

    // Brutalist high-contrast B&W upper celluloid layer (v3 crisp contrast)
    vec3 bwRaw = texture2D(uVideoA, uvA).rgb;
    float lum = dot(bwRaw, vec3(0.299, 0.587, 0.114));
    float bwContrast = smoothstep(0.08, 0.92, lum);
    vec3 layerBW = vec3(bwContrast) * (0.94 + uBass * 0.14);

    // Blazing nocturnal phoenix fire lower layer with hue-preserving luminance roll-off
    vec3 rawFire = texture2D(uVideoB, uvB).rgb * vec3(1.16, 0.96, 0.88);
    float fireLum = dot(rawFire, vec3(0.299, 0.587, 0.114));
    vec3 layerFire = rawFire / (1.0 + fireLum * 0.18);

    // Organic jagged celluloid burn frontier driven by persistent brush mask + noise + drum bass
    float rawMask = texture2D(uTrailTex, vUv).b;
    float n = fbm2D(vUv * 6.8 + vec2(uTime * 0.12, -uTime * 0.18));
    float bassExpand = uBass * uHasDropped * 0.14;
    float burnField = rawMask * 1.18 + (n - 0.38) * 0.36 * smoothstep(0.03, 0.25, rawMask) + bassExpand * smoothstep(0.05, 0.35, rawMask);

    // Inner burned-through window revealing phoenix fire
    float fireReveal = smoothstep(0.46, 0.62, burnField);

    // Scorched charcoal rim & glowing ember amber edge
    float charRim = smoothstep(0.28, 0.48, burnField) * (1.0 - fireReveal);
    float emberGlow = exp(-pow((burnField - 0.49) * 14.0, 2.0)) * smoothstep(0.02, 0.12, rawMask);

    vec3 emberCol = mix(vec3(0.95, 0.24, 0.04), vec3(1.0, 0.84, 0.28), n);
    vec3 col = mix(layerBW, layerBW * 0.12, charRim * 0.9);
    col = mix(col, layerFire, fireReveal);
    col += emberCol * emberGlow * (1.35 + uBass * 0.75);

    // Subtle seismic bass flash right on the tribal drum slam
    col += vec3(1.0, 0.42, 0.12) * uDropPulse * 0.38;

    float vig = softVignette(vUv, 0.3, 0.98);
    col *= mix(0.48, 1.04, vig);
    col += filmGrain35mm(gl_FragCoord.xy, uTime) * 1.25;

    gl_FragColor = vec4(col, 1.0);
  }
`;
