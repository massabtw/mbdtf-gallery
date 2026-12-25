import { GLSL_COMMON_HELPERS } from "./common";

export const powerBaroqueFrescoFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // Unbroken 16s Marco Brambilla POWER fresco
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform vec2 uShockOrigin;
  uniform float uShockTime;
  uniform float uDropPulse;
  uniform float uMediaAspectA;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 m = uMouse - 0.5;

    // 2.5D baroque perspective warp tilting smoothly toward cursor
    vec2 p = vUv - 0.5;
    float tiltX = m.x * 0.24;
    float tiltY = m.y * 0.16;
    float denom = 1.0 + p.x * tiltX + p.y * tiltY;
    vec2 perspUv = (p / max(denom, 0.72)) * 0.94 + 0.5 - m * 0.025;

    // Radial golden shockwave expanding from click point
    float distShock = length((vUv - uShockOrigin) * vec2(screenAspect, 1.0));
    float waveRadius = uShockTime * 1.15;
    float shockActive = smoothstep(1.6, 0.0, uShockTime);
    float ring = exp(-pow((distShock - waveRadius) * 14.0, 2.0)) * shockActive;
    vec2 shockDir = normalize(vUv - uShockOrigin + vec2(0.0001));
    perspUv += shockDir * ring * 0.026;

    vec2 uvA = coverUv(perspUv, uMediaAspectA, screenAspect);

    // Restrained chromatic split on strong POWER bass hits & click shock
    float chroma = ring * 0.012 + max(0.0, uBass - 0.45) * 0.008 + uDropPulse * 0.01;
    vec3 col = chromaticSample(uVideoA, uvA, shockDir, chroma);

    // Antique gold lighting sweep & contained baroque lightning on heavy bass
    vec3 gold = vec3(0.95, 0.78, 0.28);
    float shaft = exp(-pow(((vUv.x - 0.5) + (vUv.y - 0.5) * 0.42 - m.x * 0.35) * 4.2, 2.0));
    col += gold * shaft * (0.04 + pow(uBass, 2.0) * 0.28);
    col += gold * ring * 0.72;
    col += vec3(1.0, 0.92, 0.66) * uDropPulse * 0.38;

    // Subtle rich museum shadow frame at edges
    float vig = softVignette(vUv, 0.3, 0.96);
    col *= mix(0.46, 1.08, vig);
    col += filmGrain35mm(gl_FragCoord.xy, uTime);

    gl_FragColor = vec4(col, 1.0);
  }
`;
