import { GLSL_COMMON_HELPERS } from "./common";

export const devilOilFluidFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // 100% nocturnal warm dark candlelit luxury
  uniform sampler2D uVideoB; // Nocturnal golden fireworks sky
  uniform sampler2D uTrailTex; // Persistent thick impasto vector field (RG = dx,dy, B = wet paint height)
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uTreble;
  uniform float uDropPulse;
  uniform float uMediaAspectA;
  uniform float uMediaAspectB;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 texel = vec2(1.0 / 512.0, 1.0 / 288.0) * 2.4;

    vec3 trail = texture2D(uTrailTex, vUv).rgb;
    vec2 vel = (trail.rg - 0.5) * 2.0;
    float heightC = clamp(trail.b, 0.0, 1.0);

    // Compute 2D height gradient of the brushstrokes for true impasto ridges & wet-oil specular highlights
    float hL = clamp(texture2D(uTrailTex, vUv - vec2(texel.x, 0.0)).b, 0.0, 1.0);
    float hR = clamp(texture2D(uTrailTex, vUv + vec2(texel.x, 0.0)).b, 0.0, 1.0);
    float hD = clamp(texture2D(uTrailTex, vUv - vec2(0.0, texel.y)).b, 0.0, 1.0);
    float hU = clamp(texture2D(uTrailTex, vUv + vec2(0.0, texel.y)).b, 0.0, 1.0);
    vec2 grad = vec2(hR - hL, hU - hD);

    float density = smoothstep(0.03, 0.80, heightC);

    // Thick wet oil-paint advection physically dragging candle pixels in the stroke direction
    float oilNoise = fbm2D(vUv * 4.8 + vel * 2.2 + vec2(uTime * 0.05, -uTime * 0.04));
    vec2 curl = vec2(sin(oilNoise * 6.2831), cos(oilNoise * 6.2831));
    vec2 oilOffset = -vel * density * 0.145 - grad * 0.036 + curl * density * 0.014;

    vec2 uvA = coverUv(vUv + oilOffset, uMediaAspectA, screenAspect);
    vec2 uvB = coverUv(vUv + oilOffset * 0.42, uMediaAspectB, screenAspect);

    // Multi-tap impasto paint smear along stroke direction so brushstrokes feel physically viscous
    vec3 candleCore = texture2D(uVideoA, uvA).rgb;
    vec3 candleSmear = texture2D(uVideoA, coverUv(vUv + oilOffset * 0.55, uMediaAspectA, screenAspect)).rgb;
    vec3 candles = mix(candleCore, candleSmear, density * 0.42) * vec3(1.06, 0.94, 0.82);

    vec3 fireworks = texture2D(uVideoB, uvB).rgb * vec3(1.16, 0.98, 0.80);

    // Organic furrows part the dark oil coat to reveal nocturnal golden fireworks glowing underneath
    float furrowMask = smoothstep(0.16, 0.78, heightC * 1.18 + (oilNoise - 0.46) * 0.28 * smoothstep(0.02, 0.25, heightC));
    vec3 underGlow = max(candles * 0.65, fireworks * 1.12);
    vec3 blended = mix(candles, underGlow, furrowMask * 0.88);

    // Physical wet-paint impasto ridge specular reflecting candlelight & restrained gold leaf on Mike Dean's solo
    vec3 impastoNormal = normalize(vec3(-grad.x * 7.5, -grad.y * 7.5, 1.0));
    vec3 lightDir = normalize(vec3((uMouse.x - 0.5) * 1.2 + 0.35, (uMouse.y - 0.5) * 1.2 + 0.45, 0.85));
    vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
    float ridgeSpec = pow(max(dot(impastoNormal, halfVec), 0.0), 18.0) * smoothstep(0.02, 0.18, length(grad));

    float soloEnergy = clamp(uMid * 0.78 + uTreble * 0.58, 0.0, 1.0);
    vec3 candleGold = vec3(0.95, 0.68, 0.26);
    blended += candleGold * ridgeSpec * (0.42 + soloEnergy * 0.95);

    // Subtle shadowed oil trough depth along back side of strokes
    float ridgeShadow = clamp(-dot(grad, lightDir.xy) * 2.4, 0.0, 0.32);
    blended *= 1.0 - ridgeShadow * smoothstep(0.05, 0.3, heightC);

    blended *= 1.0 + uDropPulse * 0.16 + uBass * 0.07;

    float vig = softVignette(vUv, 0.30, 0.96);
    blended *= mix(0.40, 1.04, vig);
    blended += filmGrain35mm(gl_FragCoord.xy, uTime) * 0.75;

    gl_FragColor = vec4(blended, 1.0);
  }
`;
