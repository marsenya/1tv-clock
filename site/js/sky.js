// Небо на WebGL; без WebGL остаётся простой градиент.
const SCENES = [
  // seed, порог облачности (меньше — плотнее), масштаб, вспышка
  [1.0, 0.57, 2.3, 0.0],
  [4.0, 0.63, 2.7, 0.0],
  [9.0, 0.53, 2.0, 0.0],
  [13.0, 0.59, 3.0, 0.0],
  [17.0, 0.57, 2.2, 0.75],
  [23.0, 0.61, 1.8, 0.0],
];
const PERIOD = 8;       // секунд на сцену
const TRANSITION = 1.6; // секунд на переход

export async function createSky(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  const fallback = () => {
    canvas.style.background = 'linear-gradient(#041250, #2b4ea0 55%, #a9b9e6)';
    return () => {};
  };
  if (!gl) return fallback();

  const source = await (await fetch(new URL('../shaders/sky.frag', import.meta.url))).text();
  let uniforms;

  function build() {
    const program = gl.createProgram();
    const vertex = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
    for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, source]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uniforms = Object.fromEntries(['uRes', 'uTime', 'uA', 'uB', 'uMix', 'uPanel']
      .map((n) => [n, gl.getUniformLocation(program, n)]));
    return true;
  }
  if (!build()) return fallback();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', build);

  return function render(date, lay) {
    // разрешение неба ограничено: облака мягкие, а батарея целее
    const scale = Math.min(1, 1100 / Math.max(innerWidth, innerHeight));
    const w = Math.round(innerWidth * scale), h = Math.round(innerHeight * scale);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    const t = date.getTime() / 1000 + 1; // смена сцен, как в оригинале, около :47
    const index = Math.floor(t / PERIOD);
    const progress = Math.min(1, (t % PERIOD) / TRANSITION);
    gl.uniform2f(uniforms.uRes, w, h);
    gl.uniform1f(uniforms.uTime, t % 4096);
    gl.uniform4fv(uniforms.uA, SCENES[(index + SCENES.length - 1) % SCENES.length]);
    gl.uniform4fv(uniforms.uB, SCENES[index % SCENES.length]);
    gl.uniform1f(uniforms.uMix, progress);
    gl.uniform4f(uniforms.uPanel, w / 2, h / 2,
      318 * lay.k * scale, 162 * lay.k * lay.stretch * scale);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
