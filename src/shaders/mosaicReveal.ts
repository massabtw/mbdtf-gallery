export const mosaicRevealVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const mosaicRevealFragmentShader = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform float uImageAspect;
  uniform float uCanvasAspect;
  uniform float uTime;
  uniform float uReveal;
  uniform float uBass;
  uniform float uMid;
  uniform float uMelt;
  uniform float uGoldGlow;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  vec2 coverUv(vec2 uv, float imgAspect, float canvasAspect) {
    vec2 result = uv;
    if (canvasAspect > imgAspect) {
      float scale = imgAspect / canvasAspect;
      result.y = (uv.y - 0.5) * scale + 0.5;
    } else {
      float scale = canvasAspect / imgAspect;
      result.x = (uv.x - 0.5) * scale + 0.5;
    }
    return result;
  }

  void main() {
    vec2 centered = vUv - 0.5;
    float dist = length(centered);

    // Subtle organic wave ripple driven by music & melt state
    float rippleStrength = (uBass * 0.009 + uMid * 0.005 + uMelt * 0.022);
    vec2 warp = vec2(
      sin(vUv.y * 11.0 + uTime * 1.4 + uBass * 3.0),
      cos(vUv.x * 11.0 - uTime * 1.1 + uMid * 2.5)
    ) * rippleStrength;

    // Censored mosaic wave mask: reveals organically from center outward
    float n = noise(vUv * 5.2 + vec2(uTime * 0.14, -uTime * 0.11));
    float frontier = dist * 1.18 + (n - 0.5) * 0.24;
    float revealEdge = uReveal * 1.16 - 0.08;
    float sharpMask = smoothstep(revealEdge + 0.14, revealEdge - 0.14, frontier);
    float edgeGlow = exp(-pow((frontier - revealEdge) * 8.5, 2.0)) * smoothstep(0.02, 0.18, uReveal) * smoothstep(1.02, 0.82, uReveal);

    // Step pixelation grid from coarse 10x10 blocks to crisp full resolution
    float baseBlocks = mix(10.0, 96.0, pow(clamp(uReveal, 0.0, 1.0), 1.45));
    vec2 grid = vec2(baseBlocks, baseBlocks);
    vec2 mosaicUv = (floor((vUv + warp * 0.3) * grid) + 0.5) / grid;

    // Blend clean full-res artwork with mosaic tiles
    vec2 uvClean = coverUv(clamp(vUv + warp, 0.001, 0.999), uImageAspect, uCanvasAspect);
    vec2 uvMosaic = coverUv(clamp(mosaicUv, 0.001, 0.999), uImageAspect, uCanvasAspect);

    vec3 colClean = texture2D(uTexture, uvClean).rgb;
    vec3 colMosaic = texture2D(uTexture, uvMosaic).rgb;

    // Add hairline golden grout glints while pixelated
    vec2 cell = fract(vUv * grid);
    float grout = smoothstep(0.045, 0.0, min(min(cell.x, 1.0 - cell.x), min(cell.y, 1.0 - cell.y)));
    float groutOpacity = (1.0 - sharpMask) * (1.0 - smoothstep(0.75, 1.0, uReveal)) * 0.28;

    vec3 gold = vec3(0.86, 0.70, 0.24);
    vec3 brightGold = vec3(1.0, 0.89, 0.52);

    vec3 color = mix(colMosaic, colClean, sharpMask);

    // Slight baroque oil chromatic split during heavy bass or melt
    float chroma = (uBass * 0.0028 + uMelt * 0.006);
    if (chroma > 0.0005) {
      float r = texture2D(uTexture, clamp(uvClean + vec2(chroma, 0.0), 0.001, 0.999)).r;
      float b = texture2D(uTexture, clamp(uvClean - vec2(chroma, 0.0), 0.001, 0.999)).b;
      color.r = mix(color.r, r, sharpMask * 0.65);
      color.b = mix(color.b, b, sharpMask * 0.65);
    }

    // Golden frontier sheen as mosaic melts away
    color = mix(color, brightGold, grout * groutOpacity);
    color += gold * edgeGlow * (0.55 + uBass * 0.6 + uGoldGlow * 0.55);

    // Warm gallery sheen & bass pulse luminescence
    float sheen = pow(max(0.0, 1.0 - distance(vUv, vec2(0.28 + sin(uTime * 0.35) * 0.14, 0.26))), 2.6);
    color += gold * sheen * (0.045 + uGoldGlow * 0.08 + uBass * 0.05);

    // Subtle canvas vignette
    float vig = smoothstep(0.92, 0.36, dist);
    color *= mix(0.76, 1.04, vig);

    // Gentle canvas micro-grain
    float grain = (hash(gl_FragCoord.xy + fract(uTime * 17.0) * 100.0) - 0.5) * 0.028;
    color += grain;

    gl_FragColor = vec4(color, 1.0);
  }
`;
