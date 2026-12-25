import { GLSL_COMMON_HELPERS } from "./common";

export const devilOilFluidFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // Candlelit banquet night
  uniform sampler2D uVideoB; // Golden fireworks sky
  uniform sampler2D uArtwork; // Translucent 05-priest.jpg painting layer
  uniform sampler2D uTrailTex; // Persistent velocity smudge canvas (RG = dx,dy, B = density)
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
    float density = clamp(trail.b, 0.0, 1.0);

    // Physical wet oil-paint advection / smudge distortion
    float swirl = fbm2D(vUv * 5.2 + vel * 2.2 + vec2(uTime * 0.08, -uTime * 0.06));
    vec2 smudgeUv = vUv - vel * density * 0.095 + vec2(sin(swirl * 6.2831), cos(swirl * 6.2831)) * density * 0.012;

    vec2 uvA = coverUv(smudgeUv, uMediaAspectA, screenAspect);
    vec2 uvB = coverUv(vUv - vel * density * 0.04, uMediaAspectB, screenAspect);
    vec2 uvArt = coverUv(smudgeUv, 1.0, screenAspect);

    vec3 banquet = texture2D(uVideoA, uvA).rgb;
    vec3 fireworks = texture2D(uVideoB, uvB).rgb;
    vec3 painting = texture2D(uArtwork, uvArt).rgb;

    // Warm antique oil grading on banquet base
    banquet = mix(banquet, banquet * vec3(1.08, 0.94, 0.80), 0.55);

    // Wet brushstroke reveals fireworks & painting underneath
    vec3 revealed = mix(fireworks * 1.15, painting * 1.08, 0.42);
    vec3 col = mix(banquet, revealed, smoothstep(0.08, 0.85, density) * 0.86);

    // Subtle impasto brushwork specular relief
    float impasto = abs(simplexNoise2D(smudgeUv * 42.0)) * density;
    col += vec3(0.95, 0.82, 0.45) * impasto * 0.14;

    // Mike Dean solo (uMid + uTreble) ignites molten liquid-gold veins along brushed paths!
    float soloEnergy = clamp((uMid * 0.65 + uTreble * 0.85) * 1.15, 0.0, 1.4);
    float veinEdge = smoothstep(0.08, 0.36, density) * (1.0 - smoothstep(0.45, 0.95, density));
    float veinNoise = smoothstep(0.45, 0.88, fbm2D(vUv * 9.0 - vel * 3.0 + uTime * 0.2));
    vec3 liquidGold = vec3(1.0, 0.82, 0.26);
    col += liquidGold * (veinEdge * 0.65 + veinNoise * density * 0.55) * (0.28 + soloEnergy * 0.95);

    // Drop pulse when guitar solo enters
    col += vec3(0.98, 0.78, 0.24) * uDropPulse * 0.34;

    float vig = softVignette(vUv, 0.3, 0.96);
    col *= mix(0.42, 1.06, vig);
    col += filmGrain35mm(gl_FragCoord.xy, uTime);

    gl_FragColor = vec4(col, 1.0);
  }
`;
