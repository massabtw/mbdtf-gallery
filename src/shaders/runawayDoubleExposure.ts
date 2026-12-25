import { GLSL_COMMON_HELPERS } from "./common";

export const runawayDoubleExposureFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // Ballerinas
  uniform sampler2D uVideoB; // Red suit MPC
  uniform sampler2D uTrailTex; // Persistent golden mouse trail mask
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uVelocity;
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uHold; // 0..1 hold-to-melt liquid gold
  uniform float uDropPulse; // 0..1 impact pulse at dropSec
  uniform float uMediaAspectA;
  uniform float uMediaAspectB;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    vec3 trailSample = texture2D(uTrailTex, vUv).rgb;
    float trailMask = clamp(trailSample.b, 0.0, 1.0);

    // Liquid gold heat wave distortion when holding click
    vec2 heatWarp = vec2(
      sin(vUv.y * 16.0 + uTime * 3.1) * 0.012,
      cos(vUv.x * 13.0 - uTime * 2.4) * 0.015
    ) * uHold;

    vec2 subtleParallax = (uMouse - 0.5) * 0.018;
    vec2 uvA = coverUv(vUv + subtleParallax + heatWarp, uMediaAspectA, screenAspect);
    vec2 uvB = coverUv(vUv - subtleParallax * 1.4 - heatWarp * 0.6, uMediaAspectB, screenAspect);

    // Velocity & hold chromatic aberration
    vec2 chromaDir = normalize(vUv - uMouse + vec2(0.0001));
    float chromaAmt = (uVelocity * 0.016 + uHold * 0.011 + uDropPulse * 0.012 + uBass * 0.003);

    vec3 colA = chromaticSample(uVideoA, uvA, chromaDir, chromaAmt);
    vec3 colB = chromaticSample(uVideoB, uvB, -chromaDir, chromaAmt * 1.2);

    // Warm crimson/gold museum grading on ballerinas
    colA *= vec3(1.04, 0.96, 0.92);
    // Slight rich crimson lift on red-suit MPC layer
    colB *= vec3(1.14, 0.92, 0.90);

    // Double exposure blend driven by mouse trail mask + gentle base pulse at drop
    float blend = clamp(trailMask * 0.95 + uHold * 0.42 + uBass * 0.14, 0.0, 1.0);
    vec3 screenMix = 1.0 - (1.0 - colA) * (1.0 - colB * 1.08);
    vec3 col = mix(colA, mix(colB, screenMix, 0.55), blend);

    // Molten gold rim along the brushed double-exposure trail
    float goldEdge = smoothstep(0.06, 0.35, trailMask) * (1.0 - smoothstep(0.45, 0.92, trailMask));
    vec3 gold = vec3(0.92, 0.74, 0.24);
    col += gold * goldEdge * (0.48 + uBass * 0.42);

    // Hold-to-melt golden heat glow
    if (uHold > 0.01) {
      float meltNoise = fbm2D(vUv * 4.5 + vec2(0.0, -uTime * 0.9));
      col = mix(col, col * vec3(1.22, 0.95, 0.62) + gold * meltNoise * 0.28, uHold * 0.62);
    }

    // Impact pulse at dropSec
    col += mix(vec3(0.95, 0.78, 0.28), vec3(0.75, 0.08, 0.12), 0.35) * uDropPulse * 0.42;

    float vig = softVignette(vUv, 0.32, 0.96);
    col *= mix(0.42, 1.04, vig);
    col += filmGrain35mm(gl_FragCoord.xy, uTime);

    gl_FragColor = vec4(col, 1.0);
  }
`;
