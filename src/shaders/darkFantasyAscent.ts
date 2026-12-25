import { GLSL_COMMON_HELPERS } from "./common";

export const darkFantasyAscentFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uVideoA; // Misty crimson forest run
  uniform sampler2D uVideoB; // Meteor + crimson parade
  uniform sampler2D uTextMask; // Offscreen Bodoni Moda knockout text mask
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uTime;
  uniform float uBass;
  uniform float uMid;
  uniform float uAscent; // 0..1 vertical ascent controlled by wheel/drag
  uniform float uKnockoutAlpha; // 0..1 window at dropSec ("CAN WE GET MUCH HIGHER?")
  uniform float uMediaAspectA;
  uniform float uMediaAspectB;

  varying vec2 vUv;

  ${GLSL_COMMON_HELPERS}

  void main() {
    float screenAspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 par = (uMouse - 0.5) * 0.032;

    // Parallax vertical ascent across layers: forest -> meteor/parade -> golden sky zenith
    vec2 uvA = coverUv(vUv + vec2(par.x * 0.8, (uAscent - 0.25) * 0.14 + par.y * 0.7), uMediaAspectA, screenAspect);
    vec2 uvB = coverUv(vUv + vec2(par.x * 1.6, (uAscent - 0.65) * 0.18 + par.y * 1.3), uMediaAspectB, screenAspect);

    vec3 forest = texture2D(uVideoA, uvA).rgb;
    vec3 meteor = texture2D(uVideoB, uvB).rgb;

    // Crimson velvet mist lower layer
    float mistNoise = fbm2D(vec2(vUv.x * 2.5 + uTime * 0.08, vUv.y * 2.2 - uAscent * 1.4));
    vec3 crimsonMist = mix(vec3(0.06, 0.01, 0.015), vec3(0.46, 0.04, 0.06), mistNoise);

    // Golden sky zenith upper layer
    float skyGrad = smoothstep(0.15, 0.95, vUv.y + uAscent * 0.35);
    vec3 skyCol = mix(vec3(0.28, 0.05, 0.06), vec3(0.95, 0.72, 0.28), pow(skyGrad, 1.5)) * (0.65 + mistNoise * 0.55);

    // Smooth vertical crossfade between forest and meteor/parade based on ascent
    float meteorMix = smoothstep(0.18, 0.68, uAscent + sin(uTime * 0.18) * 0.08);
    vec3 scene = mix(forest, meteor, meteorMix);

    // Infuse crimson mist at bottom and golden zenith glow at top
    float mistMask = (1.0 - smoothstep(0.0, 0.55, vUv.y)) * (1.0 - uAscent * 0.7);
    scene = mix(scene, crimsonMist, mistMask * 0.42);
    float zenithMask = smoothstep(0.62, 1.0, uAscent) * smoothstep(0.2, 1.0, vUv.y);
    scene = mix(scene, skyCol, zenithMask * 0.52);

    // Audio-reactive crimson-gold lift
    scene *= 1.0 + uBass * 0.16;

    // Knockout Typography Window at dropSec ("CAN WE GET MUCH HIGHER?")
    if (uKnockoutAlpha > 0.005) {
      float mask = texture2D(uTextMask, vUv).r;
      // Blazing fiery composite visible INSIDE the giant Bodoni Moda letters
      vec3 blaze = mix(meteor * 1.35, vec3(1.0, 0.68, 0.22), 0.38) * (1.15 + uBass * 0.45);
      // Dark obsidian border outside the letters so letterforms punch like cinema title cards
      vec3 outer = scene * 0.22;
      vec3 knockout = mix(outer, blaze, mask);
      scene = mix(scene, knockout, uKnockoutAlpha);
    }

    float vig = softVignette(vUv, 0.3, 0.96);
    scene *= mix(0.4, 1.06, vig);
    scene += filmGrain35mm(gl_FragCoord.xy, uTime);

    gl_FragColor = vec4(scene, 1.0);
  }
`;
