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

    // Clean 2.5D baroque perspective tilt responding smoothly to (mouseX, mouseY)
    vec2 p = vUv - 0.5;
    float denom = 1.0 + p.x * (m.x * 0.22) + p.y * (m.y * 0.15);
    vec2 perspUv = (p / max(denom, 0.76)) * 0.93 + 0.5 - m * 0.022;

    // Clean glassy optical refraction wave on click (ZERO yellow stain, ZERO heavy RGB split!)
    float distShock = length((vUv - uShockOrigin) * vec2(screenAspect, 1.0));
    float waveRadius = uShockTime * 1.15;
    float shockActive = smoothstep(1.35, 0.0, uShockTime);
    float ring = exp(-pow((distShock - waveRadius) * 16.0, 2.0)) * shockActive;
    vec2 shockDir = normalize(vUv - uShockOrigin + vec2(0.0001));
    perspUv += shockDir * ring * 0.024;

    vec2 uvA = coverUv(perspUv, uMediaAspectA, screenAspect);
    vec3 col = texture2D(uVideoA, uvA).rgb;

    // Subtle crisp glass specular rim on click ripple + restrained contrast/exposure pulse on bass
    col *= 1.0 + ring * 0.24 + uBass * 0.12 + uDropPulse * 0.16;
    col = pow(max(col, 0.0), vec3(1.0 - uBass * 0.06));

    float vig = softVignette(vUv, 0.34, 0.96);
    col *= mix(0.52, 1.04, vig);
    col += filmGrain35mm(gl_FragCoord.xy, uTime) * 0.65;

    gl_FragColor = vec4(col, 1.0);
  }
`;
