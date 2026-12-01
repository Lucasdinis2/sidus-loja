/**
 * Shaders do filme.
 *  - Enquadramento "cover" com câmera (zoom + centro) e extensão do fundo do
 *    estúdio quando o plano abre além da foto (amostra borrada pela borda).
 *  - Gradação de marca: duotone ink→bone de dia; ink→azul à noite, com estrelas.
 *  - Transição: a foto seguinte "queima" através da atual por uma máscara de
 *    ruído que sobe do chão, com borda de luz azul (estrela).
 *  - Lente/luneta sob o cursor: amplia e inverte dia/noite dentro do círculo.
 *  - Aberração cromática proporcional à velocidade de rolagem + grão.
 */

export const vertex = /* glsl */ `
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const fragment = /* glsl */ `
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTexA;
uniform sampler2D uTexB;
uniform vec4 uViewA;
uniform vec4 uViewB;
uniform float uHasB;
uniform float uMix;
uniform float uNightA;
uniform float uNightB;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uVel;
uniform vec2 uMouse;
uniform float uLens;
uniform float uLensR;
uniform vec3 uInk;
uniform vec3 uBone;
uniform vec3 uAzul;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

// Luminância da foto na posição de tela s (0–1, y para baixo).
float lumAt(sampler2D t, vec4 view, vec2 s) {
  vec2 iuv = view.xy + (s - 0.5) * view.zw;
  vec2 cl = clamp(iuv, vec2(0.0015), vec2(0.9985));
  // Distância até a borda da foto (negativa fora dela): o desfoque cresce
  // gradualmente desde antes da borda, sem emenda visível.
  vec2 e = min(iuv, 1.0 - iuv);
  float ed = min(e.x, e.y);
  float bias = smoothstep(0.06, -0.32, ed) * 7.5;
  vec3 c = texture(t, vec2(cl.x, 1.0 - cl.y), bias).rgb;
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec3 grade(float l, float night) {
  l = clamp((l - 0.025) / 0.95, 0.0, 1.0);
  l = mix(l, l * l * (3.0 - 2.0 * l), 0.4);
  vec3 day = mix(uInk, uBone, l);
  float ln = pow(l, 1.3);
  vec3 nightCol = mix(vec3(0.010, 0.010, 0.030), uAzul * 0.92, ln);
  nightCol = mix(nightCol, vec3(0.58, 0.6, 1.0), smoothstep(0.86, 1.0, l) * 0.4);
  return mix(day, nightCol, night);
}

float stars(vec2 px, float t) {
  vec2 g = px / 3.4;
  vec2 id = floor(g);
  float h = hash(id);
  float on = step(0.9972, h);
  float d = length(fract(g) - 0.5);
  float tw = 0.5 + 0.5 * sin(t * (1.2 + h * 3.0) + h * 40.0);
  float s = on * smoothstep(0.55, 0.0, d) * (0.45 + 0.55 * tw);

  vec2 g2 = px / 26.0;
  vec2 id2 = floor(g2);
  float h2 = hash(id2 + 7.13);
  vec2 jitter = (vec2(hash(id2 + 1.1), hash(id2 + 2.2)) - 0.5) * 0.5;
  vec2 f2 = fract(g2) - 0.5 - jitter;
  float big = step(0.982, h2);
  float core = 0.018 / (length(f2) + 0.018);
  float cross = max(0.0, 1.0 - abs(f2.x) * 28.0) * max(0.0, 1.0 - abs(f2.y) * 2.6)
              + max(0.0, 1.0 - abs(f2.y) * 28.0) * max(0.0, 1.0 - abs(f2.x) * 2.6);
  float pulse = 0.65 + 0.35 * sin(t * 1.7 + h2 * 20.0);
  return s + big * (core * 0.9 + cross * 0.35) * pulse;
}

vec3 shade(sampler2D t, vec4 view, vec2 s, float ca, float night, vec2 px, float lumBg) {
  float l = lumAt(t, view, s);
  vec3 col;
  if (ca > 0.0004) {
    float lr = lumAt(t, view, s + vec2(0.0, ca));
    float lb = lumAt(t, view, s - vec2(0.0, ca));
    col = vec3(grade(lr, night).r, grade(l, night).g, grade(lb, night).b);
  } else {
    col = grade(l, night);
  }
  // Estrelas aparecem onde a foto era clara (o "céu" do estúdio).
  float st = stars(px / uDpr, uTime) * night * smoothstep(0.32, 0.78, l);
  col += st * vec3(0.86, 0.88, 1.0);
  return col;
}

void main() {
  vec2 s = vec2(vUv.x, 1.0 - vUv.y);
  vec2 px = s * uRes;
  float aspect = uRes.x / uRes.y;

  // Lente
  float dm = distance(px, uMouse);
  float lensR = uLensR * uDpr * uLens;
  float inLens = (1.0 - smoothstep(lensR - 1.5 * uDpr, lensR, dm)) * step(0.01, uLens);
  vec2 sm = uMouse / uRes;
  vec2 sl = mix(s, sm + (s - sm) / 1.85, inLens);

  // Distorção de velocidade (leve curvatura vertical)
  sl.y += sin(s.x * 3.14159) * uVel * 0.01;

  // Máscara de transição
  float n = fbm(vec2(s.x * aspect, s.y) * 2.3 + vec2(0.0, uTime * 0.05));
  float w = (1.0 - s.y) * 0.55 + n * 0.45;
  float edgeP = uMix * 1.32 - 0.16;
  float mask = uHasB * smoothstep(w - 0.04, w + 0.04, edgeP);

  vec2 grad = vec2(fbm(s * 3.0 + 1.7), fbm(s * 3.0 + 4.1)) - 0.5;
  vec2 sA = (sl - 0.5) / (1.0 + uMix * 0.07) + 0.5 + grad * uMix * 0.06;
  vec2 sB = (sl - 0.5) / (1.07 - uMix * 0.07) + 0.5 - grad * (1.0 - uMix) * 0.06;

  float ca = clamp(abs(uVel), 0.0, 1.0) * 0.0055 + uMix * (1.0 - uMix) * 0.012;

  float nightA = mix(uNightA, 1.0 - uNightA, inLens);
  float nightB = mix(uNightB, 1.0 - uNightB, inLens);

  vec3 col = shade(uTexA, uViewA, sA, ca, nightA, px, 0.0);
  if (mask > 0.001) {
    vec3 colB = shade(uTexB, uViewB, sB, ca, nightB, px, 0.0);
    col = mix(col, colB, mask);
  }

  // Borda de luz da transição
  float edge = 1.0 - abs(mask * 2.0 - 1.0);
  edge = pow(edge, 3.0) * uHasB * step(0.002, uMix) * step(uMix, 0.998);
  col += uAzul * pow(edge, 1.6) * 1.05 + vec3(0.72, 0.74, 1.0) * pow(edge, 9.0) * 0.55;

  // Anel e retícula da lente
  float ring = (1.0 - smoothstep(0.0, 1.4 * uDpr, abs(dm - lensR))) * uLens;
  vec2 dl = px - uMouse;
  float tick = step(abs(dl.x), 0.7 * uDpr) * step(abs(abs(dl.y) - lensR * 0.86), 6.0 * uDpr)
             + step(abs(dl.y), 0.7 * uDpr) * step(abs(abs(dl.x) - lensR * 0.86), 6.0 * uDpr);
  col = mix(col, uBone, clamp(ring + tick * uLens, 0.0, 1.0) * 0.92);

  // Vinheta
  vec2 vq = (s - 0.5) * vec2(aspect, 1.0) / max(aspect, 1.0);
  col *= mix(0.84, 1.0, smoothstep(0.85, 0.2, length(vq) * 1.25));

  // Grão
  float g = hash(px + fract(uTime * 7.31) * 113.0) - 0.5;
  col += g * 0.05;

  fragColor = vec4(col, 1.0);
}
`;
