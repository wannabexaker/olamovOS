export const VERTEX_SHADER = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

export const FRAGMENT_SHADER = `
  precision highp float;
  uniform sampler2D uScene;
  uniform sampler2D uMaps;      // r: depth, g: water, b: sparkle, a: planet
  uniform vec2  uRes;
  uniform float uTime;
  uniform vec2  uTilt;
  uniform float uImgAspect;
  uniform float uParallax, uRipple, uTwinkle, uGlow, uGlitch, uDrift, uSkyRot, uMeteors;
  varying vec2 vUv;

  const float OVERSCAN = 1.09;
  const float FOCUS = 0.10;
  const float HORIZON = 0.785;   // image-space y (top = 0) where the lake starts

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // screen uv (bottom-left origin) -> image uv (top-left origin), cover fit + overscan
  vec2 coverUv(vec2 uv) {
    float sa = uRes.x / uRes.y;
    vec2 s = vec2(1.0);
    if (sa > uImgAspect) s.y = uImgAspect / sa; else s.x = sa / uImgAspect;
    vec2 c = (uv - 0.5) * s / OVERSCAN + 0.5;
    return vec2(c.x, 1.0 - c.y);
  }

  void main() {
    vec2 A = vec2(uImgAspect, 1.0);
    vec2 base = coverUv(vUv);

    // slow breathing push-in, never reveals the edges
    float zoom = 1.0 + 0.014 * uDrift * (0.5 + 0.5 * sin(uTime * 0.045));
    base = (base - 0.5) / zoom + 0.5;

    // depth parallax, refined in a few steps to reduce stretching
    vec2 off = uTilt * vec2(0.028, 0.014) * uParallax;
    vec2 uv = base;
    float dep = 0.0;
    for (int i = 0; i < 4; i++) {
      dep = texture2D(uMaps, uv).r;
      uv = base + off * (dep - FOCUS);
    }
    vec4 m = texture2D(uMaps, uv);
    float sky = clamp(1.0 - dep * 12.0, 0.0, 1.0) * (1.0 - m.a);

    // the whole sky (stars, Milky Way, planet) turns very slowly around a pole above the frame
    float w = max(clamp(1.0 - dep * 12.0, 0.0, 1.0), m.a);
    float ang = uSkyRot * w * (0.017 * sin(uTime * 0.042) + 0.004 * sin(uTime * 0.11));
    vec2 piv = vec2(0.5, -0.7);
    vec2 p = (uv - piv) * A;
    float ca0 = cos(ang), sa0 = sin(ang);
    p = vec2(ca0 * p.x - sa0 * p.y, sa0 * p.x + ca0 * p.y);
    uv = p / A + piv;

    // lake ripples: displace the reflections, stronger closer to the viewer
    float water = m.g;
    if (water > 0.001) {
      float persp = clamp((uv.y - HORIZON) / 0.16, 0.0, 1.0);
      float freq = mix(1400.0, 420.0, persp);
      float w1 = sin(uv.y * freq + uTime * 1.7 + sin(uv.x * 23.0 + uTime * 0.4) * 2.0);
      float w2 = sin(uv.y * freq * 1.9 - uTime * 2.3 + uv.x * 61.0);
      float amp = (0.0007 + 0.0026 * persp) * uRipple * water;
      uv.x += (w1 * 0.65 + w2 * 0.35) * amp;
      uv.y += w2 * amp * 0.25;
    }

    // glitch events: rare, short horizontal band tears
    float gt = floor(uTime * 9.0);
    float event = step(0.965, hash(vec2(gt, 3.1))) * uGlitch;
    float band = step(abs(fract(vUv.y * 7.0 + hash(vec2(gt, 7.7))) - 0.5), 0.04 + 0.1 * hash(vec2(gt, 1.3)));
    uv.x += event * band * (hash(vec2(gt, 9.2)) - 0.5) * 0.035;

    // chromatic aberration: subtle always, strong during glitch
    vec2 ca = (base - 0.5) * 0.0018 * uGlitch + vec2(event * band * 0.006, 0.0);
    vec3 col;
    col.r = texture2D(uScene, uv + ca).r;
    col.g = texture2D(uScene, uv).g;
    col.b = texture2D(uScene, uv - ca).b;

    // twinkling stars and city lights: each star has its own rhythm, scintillates and flares
    float spark = texture2D(uMaps, uv).b;
    vec2 cell = floor(uv * vec2(240.0, 135.0));
    float h = hash(cell), h2 = hash(cell + 17.3);
    float spd = 0.6 + h * 4.5;
    float tw = 0.5 + 0.3 * sin(uTime * spd + h * 6.2831) + 0.2 * sin(uTime * spd * 2.7 + h2 * 6.2831);
    tw = pow(clamp(tw, 0.0, 1.0), 1.8);
    col += col * spark * (tw * 2.6 - 0.6) * uTwinkle;
    col += spark * tw * tw * mix(vec3(0.30, 0.22, 0.55), vec3(0.45, 0.45, 0.6), h2) * 0.5 * uTwinkle;

    // extra faint stars that flash in and out of the dark sky
    vec2 g = uv * vec2(960.0, 540.0);
    vec2 ci = floor(g);
    vec2 f = fract(g) - 0.5;
    if (hash(ci + 13.1) > 0.991) {
      float hh = hash(ci + 7.7);
      float b = pow(0.5 + 0.5 * sin(uTime * (0.35 + hh * 1.6) + hh * 40.0), 10.0);
      col += mix(vec3(0.7, 0.55, 1.0), vec3(0.9, 0.9, 1.0), hh) * exp(-dot(f, f) * 26.0) * b * 0.7 * sky * uTwinkle;
    }

    // shooting stars, now and then
    float P = 8.0;
    float k = floor(uTime / P);
    float tau = uTime - k * P;
    if (hash(vec2(k, 4.2)) > 0.35 && tau < 1.3 && uMeteors > 0.0) {
      vec2 s0 = vec2(mix(0.12, 0.88, hash(vec2(k, 1.7))), mix(0.03, 0.32, hash(vec2(k, 8.3))));
      float dx = hash(vec2(k, 5.5)) > 0.5 ? 1.0 : -1.0;
      vec2 dir = normalize(vec2(dx, mix(0.3, 0.65, hash(vec2(k, 2.9)))));
      vec2 head = s0 * A + dir * (tau / 1.3) * 0.5;
      vec2 rel = uv * A - head;
      float along = -dot(rel, dir);
      float perp = length(rel + dir * along);
      float trail = step(0.0, along) * (1.0 - smoothstep(0.0, 0.16, along)) * exp(-perp * perp / 2.2e-6);
      float glowHead = exp(-dot(rel, rel) / 6.0e-6);
      float fade = smoothstep(0.0, 0.12, tau) * (1.0 - smoothstep(0.85, 1.3, tau));
      col += vec3(0.85, 0.75, 1.0) * (trail + glowHead) * fade * sky * uMeteors;
    }

    // planet: slow breathing glow
    col *= 1.0 + m.a * uGlow * (0.07 + 0.07 * sin(uTime * 0.55));
    col += m.a * uGlow * vec3(0.035, 0.0, 0.07) * (0.5 + 0.5 * sin(uTime * 0.55));

    // glimmer on bright reflections in the lake
    float glim = sin(uv.y * 2600.0 - uTime * 3.0 + uv.x * 140.0) * 0.5 + 0.5;
    col += col * water * smoothstep(0.25, 0.7, dot(col, vec3(0.33))) * glim * 0.35 * uRipple;

    // scanlines, grain, faint vignette
    col *= 1.0 - 0.045 * uGlitch * (0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159));
    col += (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 0.03 * uGlitch;
    col += event * band * vec3(0.06, 0.0, 0.12);
    vec2 vq = vUv - 0.5;
    col *= 1.0 - dot(vq, vq) * 0.35;

    gl_FragColor = vec4(col, 1.0);
  }`;
