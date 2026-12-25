import { GLSL_COMMON_HELPERS } from "./common";

export const allOfTheLightsPrismFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // Nocturnal urban lights + crimson/blue rim-lit silhouettes
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uVelocity;
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uTreble;
  uniform float uHasDropped; // 0 during 6.2s Interlude -> 1 on brass explosion
  uniform float uDropPulse;
  uniform vec3 uPaletteColor; // Smoothly lerped (~0.6s): Carmesim Urbano -> Azul Cobalto -> Âmbar Sódio
  uniform float uMediaAspectA;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    float activePower = 0.22 + 0.78 * uHasDropped;

    // Vertical anamorphic fluted glass prism band centered on cursor X
    float dx = vUv.x - uMouse.x;
    float dy = vUv.y - uMouse.y;
    float prismBand = exp(-pow(dx * 5.2, 2.0));
    float widePrism = exp(-pow(dx * 2.6, 2.0));

    // Fluted glass ribs bending nocturnal lights horizontally with cursor speed
    float ribPhase = sin(dx * 48.0 - uMouse.x * 14.0);
    float refractStrength = (0.022 + min(uVelocity, 1.4) * 0.032 + uBass * 0.012) * activePower;
    vec2 prismWarp = vec2(
      ribPhase * prismBand * refractStrength + sign(dx + 0.0001) * widePrism * 0.014 * activePower,
      dy * prismBand * 0.012 * activePower
    );

    vec2 uvBase = coverUv(vUv - prismWarp, uMediaAspectA, screenAspect);
    vec3 baseCol = texture2D(uVideoA, uvBase).rgb;

    // Horizontal anamorphic optical streak sampling bright nocturnal highlights (ZERO cheap RGB glitch!)
    float streakSpan = (0.036 + min(uVelocity, 1.2) * 0.028 + uBass * 0.016) * (0.45 + 0.55 * widePrism) * activePower;
    vec3 streakAccum = vec3(0.0);
    float totalW = 0.0;
    for (int i = -2; i <= 2; i++) {
      float fi = float(i);
      float w = 1.0 - abs(fi) * 0.22;
      vec2 tapUv = coverUv(vUv - prismWarp + vec2(fi * streakSpan, 0.0), uMediaAspectA, screenAspect);
      vec3 tap = texture2D(uVideoA, tapUv).rgb;
      float tapLum = dot(tap, vec3(0.299, 0.587, 0.114));
      float highlight = smoothstep(0.36, 0.88, tapLum);
      streakAccum += tap * highlight * w;
      totalW += w;
    }
    vec3 anamorphicStreak = (streakAccum / max(totalW, 0.001));

    // Subtle glass specular line right on the fluted prism edge
    float glassEdge = pow(abs(ribPhase), 3.0) * prismBand * (0.14 + uVelocity * 0.12) * activePower;

    // Serene dark cobalt Interlude (0.0s -> 6.2s)
    vec3 interludeCol = baseCol * vec3(0.74, 0.84, 1.08) * 0.82;
    interludeCol += anamorphicStreak * vec3(0.28, 0.52, 0.96) * 0.22;

    // Post-6.2s atmospheric cinema lighting graded with smooth-lerped palette (no harsh strobe)
    vec3 graded = mix(baseCol, baseCol * (0.64 + uPaletteColor * 0.92), 0.42);
    vec3 tintedStreak = mix(anamorphicStreak, anamorphicStreak * uPaletteColor * 1.65, 0.72);
    vec3 postDropCol = graded * (0.94 + uBass * 0.14);
    postDropCol += tintedStreak * (0.48 + uBass * 0.34 + uMid * 0.16);
    postDropCol += uPaletteColor * glassEdge * 0.48;

    vec3 finalCol = mix(interludeCol, postDropCol, uHasDropped);

    // Restrained warm horn-drop swell at 6.2s
    finalCol += uPaletteColor * uDropPulse * 0.32;

    // Gentle highlight compression so anamorphic flares stay sleek & rich
    float lum = dot(finalCol, vec3(0.299, 0.587, 0.114));
    finalCol = finalCol / (1.0 + max(0.0, lum - 0.85) * 0.45);

    float vig = softVignette(vUv, 0.30, 0.96);
    finalCol *= mix(0.40, 1.04, vig);
    finalCol += filmGrain35mm(gl_FragCoord.xy, uTime) * 0.72;

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;
