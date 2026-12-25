import { GLSL_COMMON_HELPERS } from "./common";

export const allOfTheLightsPrismFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // Strobe-free nocturnal fireworks + crimson brass
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uVelocity;
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uTreble;
  uniform float uHasDropped; // 0 during 6.2s Interlude -> 1 on brass explosion
  uniform float uDropPulse;
  uniform float uPaletteIndex; // 0: Crimson Neon, 1: Electric Blue, 2: Incandescent Gold
  uniform float uMediaAspectA;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 toCursor = (vUv - uMouse) * vec2(screenAspect, 1.0);
    float dCursor = length(toCursor);
    vec2 dir = normalize(toCursor + vec2(0.0001));

    // Smooth palette blending across 3 Enter-the-Void light moods
    vec3 palCrimsonA = vec3(0.95, 0.14, 0.24);
    vec3 palCrimsonB = vec3(1.0, 0.72, 0.22);

    vec3 palBlueA = vec3(0.14, 0.56, 1.0);
    vec3 palBlueB = vec3(0.92, 0.22, 0.78);

    vec3 palGoldA = vec3(1.0, 0.80, 0.26);
    vec3 palGoldB = vec3(1.0, 0.36, 0.16);

    vec3 tintA = palCrimsonA;
    vec3 tintB = palCrimsonB;
    if (uPaletteIndex > 0.5 && uPaletteIndex < 1.5) {
      tintA = palBlueA;
      tintB = palBlueB;
    } else if (uPaletteIndex >= 1.5) {
      tintA = palGoldA;
      tintB = palGoldB;
    }

    // Refractive prism lens distortion near cursor (ramps sharply after 6.2s Interlude)
    float prismMask = smoothstep(0.42, 0.0, dCursor) * (0.35 + 0.65 * uHasDropped);
    float refractAmt = prismMask * (0.014 + uVelocity * 0.02 + uBass * 0.012);
    vec2 uvBase = coverUv(vUv - dir * refractAmt * 0.45, uMediaAspectA, screenAspect);

    // Chromatic ray split (controlled, non-strobing)
    float split = mix(0.002, 0.016 + uVelocity * 0.024 + uBass * 0.009, uHasDropped) * (0.35 + prismMask * 1.45);
    vec3 col = chromaticSample(uVideoA, uvBase, dir, split);

    // Calm cobalt/obsidian grading during the 6.2s Interlude
    vec3 interludeCol = mix(col * vec3(0.68, 0.76, 1.05), vec3(0.03, 0.05, 0.12), 0.38);
    float leak = fbm2D(vUv * 3.0 + vec2(uTime * 0.12, -uTime * 0.09));
    interludeCol += vec3(0.18, 0.28, 0.62) * leak * 0.14;

    // Kinetic Neon Prism grading after brass explosion at 6.2s
    float angle = atan(toCursor.y, toCursor.x);
    float rays = pow(max(0.0, cos(angle * 3.0 + uTime * 0.65 + uVelocity * 2.5)), 4.0);
    float prismGlow = exp(-dCursor * 4.5);

    vec3 neonCol = col * 1.08;
    neonCol += tintA * prismGlow * (0.28 + uBass * 0.36);
    neonCol += tintB * rays * exp(-dCursor * 2.2) * (0.22 + uTreble * 0.34);

    // Combine calm Interlude -> Prism Explosion seamlessly
    vec3 finalCol = mix(interludeCol, neonCol, uHasDropped);

    // Controlled luminous flash right on the 6.2s Interlude->Horns drop
    finalCol += mix(tintA, vec3(1.0, 0.94, 0.8), 0.5) * uDropPulse * 0.55;

    float vig = softVignette(vUv, 0.3, 0.96);
    finalCol *= mix(0.42, 1.08, vig);
    finalCol += filmGrain35mm(gl_FragCoord.xy, uTime);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;
