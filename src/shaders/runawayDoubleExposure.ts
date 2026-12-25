import { GLSL_COMMON_HELPERS } from "./common";

export const runawayDoubleExposureFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // Ballerinas
  uniform sampler2D uVideoB; // Frontal red suit MPC
  uniform sampler2D uTrailTex; // Persistent slow-decay organic double-exposure trail (B = paint)
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uVelocity;
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uHold; // 0..1 dramatic trance: camera push-in + vertical heat waves + deep crimson cinema bath
  uniform float uDropPulse;
  uniform float uMediaAspectA;
  uniform float uMediaAspectB;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);

    // Hypnotic slow camera push-in (1.0 -> 1.08) + deep vertical liquid oil/heat waves while holding click
    float holdZoom = 1.0 - uHold * 0.074;
    vec2 centeredUv = (vUv - 0.5) * holdZoom + 0.5;

    float waveField = fbm2D(vec2(vUv.x * 3.2, vUv.y * 5.0 - uTime * 0.85));
    vec2 heatWarp = vec2(
      sin(vUv.y * 9.0 + uTime * 2.1 + waveField * 2.4) * 0.011,
      (cos(vUv.x * 7.5 - uTime * 1.6) * 0.016 + (waveField - 0.5) * 0.024)
    ) * uHold;

    // Subtle organic liquid drift along painted strokes
    vec4 trailSample = texture2D(uTrailTex, vUv);
    float rawPaint = clamp(trailSample.b, 0.0, 1.0);
    vec2 strokeFlow = (trailSample.rg - 0.5) * 0.022 * rawPaint;

    // Simplex/fBM perturbed organic edges so strokes NEVER read as hard circles
    float edgeNoise = fbm2D(vUv * 5.4 + vec2(uTime * 0.14, -uTime * 0.18));
    float organicField = rawPaint * 1.24 + (edgeNoise - 0.44) * 0.46 * smoothstep(0.02, 0.30, rawPaint);
    float paintWindow = smoothstep(0.14, 0.78, organicField);

    vec2 subtleParallax = (uMouse - 0.5) * 0.018;
    vec2 uvA = coverUv(centeredUv + subtleParallax + heatWarp + strokeFlow * 0.6, uMediaAspectA, screenAspect);
    vec2 uvB = coverUv(centeredUv - subtleParallax * 1.35 - heatWarp * 0.7 - strokeFlow, uMediaAspectB, screenAspect);

    // Restrained high-contrast 35mm cinema sampling (zero cheap RGB split!)
    vec3 colA = texture2D(uVideoA, uvA).rgb;
    vec3 colB = texture2D(uVideoB, uvB).rgb;

    // High-contrast silver-crimson 35mm double exposure inside painted windows + trance hold
    vec3 colAContrast = smoothstep(vec3(0.04), vec3(0.96), colA);
    vec3 colBContrast = smoothstep(vec3(0.05), vec3(0.95), colB);
    vec3 screenExp = 1.0 - (1.0 - colAContrast * 0.90) * (1.0 - colBContrast * 0.95);
    vec3 silverCrimsonB = mix(colBContrast, screenExp, 0.54) * vec3(1.06, 0.96, 0.95);

    float doubleExpMix = clamp(paintWindow * 0.96 + uHold * 0.46, 0.0, 1.0);
    vec3 col = mix(colA, silverCrimsonB, doubleExpMix);

    // Whisper-subtle silver rim along the fluid transition frontier (ZERO yellow halo!)
    float frontier = paintWindow * (1.0 - paintWindow) * 4.0;
    col += vec3(0.18, 0.04, 0.05) * frontier * (0.45 + uBass * 0.35);

    // Dramatic dark crimson cinema trance grade when holding click (synced with audio low-pass muffle)
    if (uHold > 0.005) {
      float tranceCloud = fbm2D(vUv * 3.4 + vec2(0.0, -uTime * 0.45));
      vec3 crimsonBath = col * vec3(1.18, 0.68, 0.66) + vec3(0.24, 0.012, 0.022) * (0.55 + tranceCloud * 0.45);
      // Deepen blacks for dramatic cinema depth
      crimsonBath = pow(max(crimsonBath, 0.0), vec3(1.12));
      col = mix(col, crimsonBath, uHold * 0.76);
    }

    // Controlled exposure breath on dropSec + bass
    col *= 1.0 + uDropPulse * 0.20 + uBass * 0.07;

    float vig = softVignette(vUv, 0.30 - uHold * 0.08, 0.95);
    col *= mix(0.40 - uHold * 0.14, 1.04, vig);
    col += filmGrain35mm(gl_FragCoord.xy, uTime) * (0.85 + uHold * 0.35);

    gl_FragColor = vec4(col, 1.0);
  }
`;
