precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform vec4 uA;        // сцена: seed, облачность, масштаб, вспышка
uniform vec4 uB;        // следующая сцена
uniform float uMix;     // 0..1 — прогресс «полосового» перехода
uniform vec4 uPanel;    // стеклянный прямоугольник: x, y центра и полуразмеры (px)

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 r = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 6; i++) {
    v += a * noise(p);
    p = r * p;
    a *= 0.52;
  }
  return v;
}

// круглые «клубы» (шум Ворли)
float puffs(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float m = 1.0;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 o = vec2(hash(i + g), hash(i + g + 19.19));
      vec2 r = g + o - f;
      m = min(m, dot(r, r));
    }
  return 1.0 - sqrt(m);
}

float density(vec2 q, float cover) {
  vec2 warp = vec2(noise(q * 3.1), noise(q * 3.1 + 7.7)) - 0.5;
  float big = fbm(q * 0.85);
  float a = puffs(q * 3.2 + warp * 0.9);
  float b = puffs(q * 7.5 + warp * 1.6);
  float c = fbm(q * 9.0);
  return big + a * 0.2 + b * 0.09 + c * 0.09 - 0.2 - cover;
}

vec3 sky(vec2 uv, vec4 sc) {
  float age = mod(uTime, 8.0);
  // медленный «наезд» камеры и дрейф
  vec2 p = uv * (1.0 - age * 0.006);
  vec2 q = p * sc.z * vec2(0.9, 1.15) + vec2(sc.x * 7.31 + uTime * 0.025, sc.x * 3.17);

  float h = clamp(uv.y + 0.5, 0.0, 1.0);       // 0 низ, 1 верх
  vec3 col = mix(vec3(0.24, 0.43, 0.76), vec3(0.008, 0.06, 0.29), smoothstep(0.0, 0.9, h));

  float cover = sc.y - smoothstep(0.42, 0.0, h) * 0.24;  // гряда внизу кадра
  float d = density(q, cover);
  float up = density(q + vec2(-0.03, 0.065), cover);
  float far = density(q + vec2(-0.08, 0.18), cover);
  float lit = clamp(0.62 + (d - up) * 3.2 - max(far, 0.0) * 1.3, 0.0, 1.0);
  float a = smoothstep(-0.012, 0.075, d);
  vec3 cloud = mix(vec3(0.19, 0.30, 0.56), vec3(0.60, 0.71, 0.89), smoothstep(0.0, 0.55, lit));
  cloud = mix(cloud, vec3(0.97, 0.98, 1.0), smoothstep(0.55, 1.0, lit));
  cloud = mix(cloud, vec3(0.60, 0.60, 0.83), smoothstep(0.28, 0.0, h) * 0.4);
  col = mix(col, vec3(0.45, 0.58, 0.83), smoothstep(-0.16, 0.0, d) * 0.25);  // дымка у краёв
  col = mix(col, cloud, a);

  vec2 sun = uv - vec2(-0.12, 0.17);
  col += sc.w * vec3(0.75, 0.68, 1.0) * exp(-dot(sun, sun) * 22.0) * (0.8 + 0.2 * sin(uTime * 3.0));
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;

  // горизонтальные полосы разной высоты
  float y = gl_FragCoord.y / uRes.y;
  float band = floor(y * 14.0 + noise(vec2(y * 31.0, uA.x)) * 2.5);
  float start = hash(vec2(band, uB.x)) * 0.7;
  float local = clamp((uMix - start) / 0.3, 0.0, 1.0);
  float moving = sin(local * 3.14159);
  float shift = moving * (hash(vec2(band, 5.0)) - 0.5) * 0.5;

  vec2 p = uv + vec2(shift, 0.0);
  vec2 d = abs(gl_FragCoord.xy - uPanel.xy);
  float inside = step(d.x, uPanel.z) * step(d.y, uPanel.w);
  float sides = step(d.x, uPanel.z * 1.29) * step(d.y, uPanel.w) * (1.0 - inside);
  p *= 1.0 - inside * 0.05;

  vec3 col = local > 0.5 ? sky(p, uB) : sky(p, uA);
  col = mix(col, (col - 0.45) * 1.1 + 0.44, inside);
  col = mix(col, vec3(0.72, 0.80, 0.95), sides * 0.11);
  col += moving * 0.05;
  gl_FragColor = vec4(col, 1.0);
}
