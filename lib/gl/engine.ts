export type Settings = { resolution: number; brightness: number; contrast: number; dithering: number };
export const GAMEBOY_DEFAULTS: Settings = { resolution: 160, brightness: 0, contrast: 1.15, dithering: 0.6 };
export type Source = HTMLVideoElement | HTMLImageElement;

const VERT = `attribute vec2 p; varying vec2 uv;
void main(){ uv = vec2(p.x + 1.0, 1.0 - p.y) * 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision mediump float; varying vec2 uv; uniform sampler2D tex; uniform float brightness, contrast, dithering;
float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
void main(){
  float l = dot(texture2D(tex, uv).rgb, vec3(0.299, 0.587, 0.114));
  l = (l - 0.5) * contrast + 0.5 + brightness;
  float d = bayer2(0.5 * gl_FragCoord.xy) * 0.25 + bayer2(gl_FragCoord.xy) - 0.47;
  float s = floor(clamp(l + d * dithering / 3.0, 0.0, 1.0) * 3.0 + 0.5);
  vec3 c = s < 0.5 ? vec3(15,56,15) : s < 1.5 ? vec3(48,98,48) : s < 2.5 ? vec3(139,172,15) : vec3(155,188,15);
  gl_FragColor = vec4(c / 255.0, 1.0);
}`;

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false });
  if (!gl) return null;
  const program = gl.createProgram()!;
  const shaders = ([[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const).map(([type, src]) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s);
    return s;
  });
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  const max = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  const scratch = document.createElement("canvas");

  return {
    draw(source: Source, w: number, h: number, set: Settings) {
      const width = set.resolution, height = Math.max(1, Math.round((width * h) / w));
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      let input: TexImageSource = source;
      if (Math.max(w, h) > max) {
        const k = max / Math.max(w, h);
        scratch.width = w * k; scratch.height = h * k;
        scratch.getContext("2d")!.drawImage(source, 0, 0, scratch.width, scratch.height);
        input = scratch;
      }
      gl.viewport(0, 0, width, height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, input);
      for (const n of ["brightness", "contrast", "dithering"] as const) gl.uniform1f(gl.getUniformLocation(program, n), set[n]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(texture); gl.deleteBuffer(buffer); shaders.forEach(s => gl.deleteShader(s)); gl.deleteProgram(program);
    },
  };
}
