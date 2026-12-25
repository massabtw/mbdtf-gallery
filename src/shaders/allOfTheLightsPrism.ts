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
  uniform float uPaletteIndex; // 0: Deep Crimson, 1: Electric Blue, 2: Warm Amber
  uniform float uMediaAspectA;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 toCursor = (vUv - uMouse) * vec2(screenAspect, 1.0);
    float dCursor = length(toCursor);
    vec2 dir = normalize(toCursor + vec2(0.0001));

    // Curated cinema lighting moods (ZERO cheap green/red/blue RGB glitch!)
    vec3 palColor = vec3(0.76, 0.08, 0.14); // 0: Deep Crimson
    if (uPaletteIndex > 0.5 && uPaletteIndex < 1.5) {
      palColor = vec3(0.10, 0.36, 0.88); // 1: Electric Blue
    } else if (uPaletteIndex >= 1.5) {
      palColor = vec3(0.92, 0.52, 0.16); // 2: Warm Amber
    }

    // Clean optical refraction focus around cursor
    float lensMask = smoothstep(0.36, 0.0, dCursor);
    float bend = lensMask * (0.012 + uVelocity * 0.014 + uBass * 0.008) * (0.35 + 0.65 * uHasDropped);
    vec2 uvBase = coverUv(vUv - dir * bend, uMediaAspectA, screenAspect);

    vec3 col = texture2D(uVideoA, uvBase).rgb;

    // Serene dark cobalt nocturnal mood during the 6.2s Interlude
    vec3 interludeCol = col * vec3(0.76, 0.84, 1.06) * 0.82;

    // Saturated cinema light bath after the 6.2s brass drop
    float focusGlow = exp(-dCursor * 3.6);
    vec3 postDropCol = col * (0.96 + uBass * 0.14);
    postDropCol = mix(postDropCol, postDropCol * (0.72 + palColor * 0.85), 0.34);
    postDropCol += palColor * focusGlow * (0.22 + uBass * 0.24 + uMid * 0.12);

    vec3 finalCol = mix(interludeCol, postDropCol, uHasDropped);

    // Controlled exposure lift on the 6.2s horns drop (no aggressive strobe)
    finalCol += palColor * uDropPulse * 0.36;

    float vig = softVignette(vUv, 0.32, 0.96);
    finalCol *= mix(0.42, 1.04, vig);
    finalCol += filmGrain35mm(gl_FragCoord.xy, uTime) * 0.7;

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;
