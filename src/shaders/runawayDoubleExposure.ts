import { GLSL_COMMON_HELPERS } from "./common";

export const runawayDoubleExposureFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // Ballerinas
  uniform sampler2D uVideoB; // Frontal red suit MPC
  uniform sampler2D uTrailTex; // Soft feathered organic double-exposure brush mask
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uVelocity;
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uHold; // 0..1 hold-to-melt deep crimson liquid warmth
  uniform float uDropPulse;
  uniform float uMediaAspectA;
  uniform float uMediaAspectB;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    float trailMask = smoothstep(0.06, 0.88, clamp(texture2D(uTrailTex, vUv).b, 0.0, 1.0));

    // Gentle liquid heat wave only while holding click
    vec2 heatWarp = vec2(
      sin(vUv.y * 12.0 + uTime * 2.4) * 0.0085,
      cos(vUv.x * 10.0 - uTime * 1.9) * 0.0105
    ) * uHold;

    vec2 subtleParallax = (uMouse - 0.5) * 0.014;
    vec2 uvA = coverUv(vUv + subtleParallax + heatWarp, uMediaAspectA, screenAspect);
    vec2 uvB = coverUv(vUv - subtleParallax * 1.2 - heatWarp * 0.5, uMediaAspectB, screenAspect);

    // Whisper-subtle chromatic aberration ONLY on heavy bass peaks (<= 0.002, zero cheap RGB split!)
    vec2 dir = normalize(vUv - vec2(0.5) + vec2(0.0001));
    float tinyChroma = max(0.0, uBass - 0.55) * 0.0035;

    vec3 colA = tinyChroma > 0.0002 ? chromaticSample(uVideoA, uvA, dir, tinyChroma) : texture2D(uVideoA, uvA).rgb;
    vec3 colB = texture2D(uVideoB, uvB).rgb;

    // Natural 35mm cinema double-exposure blend (zero yellow ring/blob around mouse!)
    float blend = clamp(trailMask * 0.9 + uHold * 0.38, 0.0, 1.0);
    vec3 screenMix = 1.0 - (1.0 - colA * 0.94) * (1.0 - colB * 0.96);
    vec3 col = mix(colA, mix(colB, screenMix, 0.48), blend);

    // Deep crimson liquid warmth when holding click (synced with low-pass audio filter)
    if (uHold > 0.01) {
      float n = fbm2D(vUv * 3.8 + vec2(0.0, -uTime * 0.55));
      vec3 deepCrimson = vec3(0.42, 0.03, 0.05);
      col = mix(col, col * vec3(1.12, 0.84, 0.80) + deepCrimson * (0.28 + n * 0.2), uHold * 0.62);
    }

    // Subtle exposure breath on dropSec
    col *= 1.0 + uDropPulse * 0.18 + uBass * 0.05;

    float vig = softVignette(vUv, 0.34, 0.96);
    col *= mix(0.48, 1.03, vig);
    col += filmGrain35mm(gl_FragCoord.xy, uTime) * 0.75;

    gl_FragColor = vec4(col, 1.0);
  }
`;
