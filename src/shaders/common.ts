export const COMMON_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const GLSL_COMMON_HELPERS = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float simplexNoise2D(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float fbm2D(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * (simplexNoise2D(p) * 0.5 + 0.5);
      p = rot * p * 2.04;
      a *= 0.5;
    }
    return v;
  }

  vec2 coverUv(vec2 uv, float mediaAspect, float screenAspect) {
    vec2 res = uv;
    if (screenAspect > mediaAspect) {
      float s = mediaAspect / screenAspect;
      res.y = (uv.y - 0.5) * s + 0.5;
    } else {
      float s = screenAspect / mediaAspect;
      res.x = (uv.x - 0.5) * s + 0.5;
    }
    return clamp(res, 0.001, 0.999);
  }

  vec3 chromaticSample(sampler2D tex, vec2 uv, vec2 dir, float amount) {
    float r = texture2D(tex, clamp(uv + dir * amount, 0.001, 0.999)).r;
    float g = texture2D(tex, clamp(uv, 0.001, 0.999)).g;
    float b = texture2D(tex, clamp(uv - dir * amount, 0.001, 0.999)).b;
    return vec3(r, g, b);
  }

  float filmGrain35mm(vec2 fragCoord, float time) {
    return (hash21(fragCoord + fract(time * 29.71) * 512.0) - 0.5) * 0.042;
  }

  float softVignette(vec2 uv, float inner, float outer) {
    float d = length((uv - 0.5) * vec2(1.22, 1.0));
    return smoothstep(outer, inner, d);
  }

  vec3 filmBurnOverlay(vec3 col, vec2 uv, float burn, float time) {
    if (burn <= 0.001) return col;
    float leak = fbm2D(uv * 2.6 + vec2(time * 0.35, -time * 0.22));
    float edge = smoothstep(0.0, 0.85, (1.0 - abs(uv.x - 0.5) * 1.45) * 0.65 + leak * 0.65);
    vec3 crimson = vec3(0.76, 0.08, 0.06);
    vec3 amber = vec3(1.0, 0.62, 0.16);
    vec3 flare = mix(crimson, amber, pow(edge, 1.6));
    col = mix(col, col + flare * 1.45, burn * 0.88);
    col = mix(col, vec3(0.98, 0.86, 0.64), smoothstep(0.62, 1.0, burn) * edge * 0.72);
    return col;
  }
`;
