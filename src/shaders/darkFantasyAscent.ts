import { GLSL_COMMON_HELPERS } from "./common";

export const darkFantasyAscentFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // Misty crimson forest run
  uniform sampler2D uVideoB; // Night sports car + fiery crash road (zero pointed hood)
  uniform sampler2D uTextMask; // Archivo ExtraBold knockout text mask ("CAN WE GET MUCH HIGHER?")
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uAscent; // 0..1 continuous vertical scroll cross-blend (ZERO black void!)
  uniform float uKnockoutAlpha; // 0..1 window at dropSec or click
  uniform float uMediaAspectA;
  uniform float uMediaAspectB;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 par = (uMouse - 0.5) * 0.026;

    // Slight zoom-in + bounded vertical parallax so frame is 100% filled at every scroll position (0..1)
    float zoomA = 0.90 - uAscent * 0.06;
    float zoomB = 0.96 - (1.0 - uAscent) * 0.06;

    vec2 pA = (vUv - 0.5) * zoomA + 0.5 + vec2(par.x * 0.8, (uAscent - 0.5) * 0.075 + par.y * 0.6);
    vec2 pB = (vUv - 0.5) * zoomB + 0.5 + vec2(par.x * 1.3, (uAscent - 0.5) * 0.095 + par.y * 0.9);

    vec2 uvA = coverUv(pA, uMediaAspectA, screenAspect);
    vec2 uvB = coverUv(pB, uMediaAspectB, screenAspect);

    vec3 forest = texture2D(uVideoA, uvA).rgb;
    vec3 roadMeteor = texture2D(uVideoB, uvB).rgb;

    // Continuous smooth cross-blend from forest (0.0) to night car & fiery road (1.0)
    float blend = smoothstep(0.08, 0.92, uAscent);
    vec3 scene = mix(forest, roadMeteor, blend);

    // Subtle rich crimson twilight tint
    float haze = fbm2D(vec2(vUv.x * 2.2 + uTime * 0.06, vUv.y * 2.0 - uAscent * 0.9));
    scene += vec3(0.28, 0.02, 0.04) * haze * 0.14;
    scene *= 1.0 + uBass * 0.12;

    // Crisp Archivo ExtraBold knockout typography window ("CAN WE GET MUCH HIGHER?")
    // Never cuts background to dead flat black — dims the live footage softly behind bright inner fire
    if (uKnockoutAlpha > 0.005) {
      float mask = texture2D(uTextMask, vUv).r;
      vec3 innerFire = mix(roadMeteor * 1.48, forest * 1.32, 0.35) * (1.16 + uBass * 0.24) + vec3(0.14, 0.05, 0.02);
      vec3 dimmedFootage = scene * 0.34 + vec3(0.04, 0.006, 0.008);
      vec3 knockout = mix(dimmedFootage, innerFire, mask);
      scene = mix(scene, knockout, uKnockoutAlpha);
    }

    float vig = softVignette(vUv, 0.34, 0.96);
    scene *= mix(0.46, 1.04, vig);
    scene += filmGrain35mm(gl_FragCoord.xy, uTime) * 0.75;

    gl_FragColor = vec4(scene, 1.0);
  }
`;
