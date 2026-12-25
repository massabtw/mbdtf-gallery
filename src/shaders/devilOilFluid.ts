import { GLSL_COMMON_HELPERS } from "./common";

export const devilOilFluidFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // 100% nocturnal warm dark candlelit luxury
  uniform sampler2D uVideoB; // Nocturnal golden fireworks sky
  uniform sampler2D uTrailTex; // Persistent smooth velocity fluid trail (RG = dx,dy, B = density)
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
    vec3 trail = texture2D(uTrailTex, vUv).rgb;
    vec2 vel = (trail.rg - 0.5) * 2.0;
    float density = smoothstep(0.05, 0.85, clamp(trail.b, 0.0, 1.0));

    // Smooth dark liquid-oil vector flow along mouse drag path (zero dirty blob)
    float flow = fbm2D(vUv * 4.2 + vel * 1.6 + vec2(uTime * 0.06, -uTime * 0.05));
    vec2 oilOffset = -vel * density * 0.065 + vec2(sin(flow * 6.2831), cos(flow * 6.2831)) * density * 0.008;

    vec2 uvA = coverUv(vUv + oilOffset, uMediaAspectA, screenAspect);
    vec2 uvB = coverUv(vUv + oilOffset * 0.45, uMediaAspectB, screenAspect);

    vec3 candles = texture2D(uVideoA, uvA).rgb;
    vec3 fireworks = texture2D(uVideoB, uvB).rgb;

    // Rich dark nocturnal grading
    candles *= vec3(1.04, 0.94, 0.84);
    fireworks *= vec3(1.10, 0.96, 0.82);

    // Dragging smoothly unveils nocturnal fireworks flowing through the dark oil
    vec3 blended = mix(candles, max(candles * 0.72, fireworks), density * 0.82);

    // Subtle warm amber glint along flow edges during Mike Dean's guitar solo (never blown-out yellow!)
    float soloEnergy = clamp((uMid * 0.7 + uTreble * 0.5), 0.0, 1.0);
    float sheen = smoothstep(0.12, 0.42, density) * (1.0 - smoothstep(0.55, 0.96, density));
    vec3 warmAmber = vec3(0.86, 0.56, 0.22);
    blended += warmAmber * sheen * (0.14 + soloEnergy * 0.34);

    // Restrained warmth lift on solo entrance
    blended *= 1.0 + uDropPulse * 0.16 + uBass * 0.06;

    float vig = softVignette(vUv, 0.32, 0.96);
    blended *= mix(0.42, 1.04, vig);
    blended += filmGrain35mm(gl_FragCoord.xy, uTime) * 0.7;

    gl_FragColor = vec4(blended, 1.0);
  }
`;
