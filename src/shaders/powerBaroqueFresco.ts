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
    vec2 p = vUv - 0.5;

    // Bold 2.5D baroque museum perspective tilt + lateral camera pan (zoomed safely so edges never clip)
    float denom = 1.0 + p.x * (m.x * 0.40) + p.y * (m.y * 0.28);
    vec2 perspUv = (p / max(denom, 0.72)) * 0.86 + 0.5 - m * 0.046;

    // Full-screen clean gravitational glass lens wave on click (pure optical UV refraction, ZERO RGB glitch!)
    vec2 aspectScale = vec2(screenAspect, 1.0);
    float distShock = length((vUv - uShockOrigin) * aspectScale);
    float waveRadius = uShockTime * 1.48;
    float shockActive = smoothstep(1.55, 0.0, uShockTime);
    float waveBand = exp(-pow((distShock - waveRadius) * 12.5, 2.0)) * shockActive;
    float innerWave = exp(-pow((distShock - (waveRadius - 0.08)) * 18.0, 2.0)) * shockActive;
    vec2 shockDir = normalize(vUv - uShockOrigin + vec2(0.0001));
    perspUv += shockDir * (waveBand * 0.044 - innerWave * 0.018);

    vec2 uvA = coverUv(perspUv, uMediaAspectA, screenAspect);
    vec3 raw = texture2D(uVideoA, uvA).rgb;

    // Dramatic museum chiaroscuro beam centered on cursor (lifts baroque gold detail, deepens periphery)
    vec2 dMouse = (vUv - uMouse) * aspectScale;
    float distMouse = length(dMouse);
    float galleryBeam = exp(-distMouse * distMouse * 3.1);
    float verticalShaft = exp(-pow(dMouse.x * 2.1, 2.0)) * 0.22;
    float lightMask = clamp(galleryBeam + verticalShaft, 0.0, 1.0);

    // Rich dark museum shadow outside beam, crisp sculpted warm highlights inside beam (never a yellow stain!)
    vec3 shadowFresco = pow(max(raw, 0.0), vec3(1.18)) * 0.48;
    vec3 litFresco = pow(max(raw, 0.0), vec3(0.94)) * vec3(1.07, 1.02, 0.94) * (1.24 + uBass * 0.14);
    vec3 col = mix(shadowFresco, litFresco, smoothstep(0.02, 0.92, lightMask));

    // Crisp optical glass rim & controlled exposure pulse on click + bass hits
    float lensRim = waveBand * (0.28 + uBass * 0.18);
    col *= 1.0 + lensRim + uDropPulse * 0.18 + uBass * 0.08;

    float vig = softVignette(vUv, 0.30, 0.96);
    col *= mix(0.46, 1.04, vig);
    col += filmGrain35mm(gl_FragCoord.xy, uTime) * 0.72;

    gl_FragColor = vec4(col, 1.0);
  }
`;
