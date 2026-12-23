import type { Mode } from "@/lib/media";
export type Settings = { resolution: number; pixel: number; color: number; dithering: number; brightness: number; contrast: number; palette: number };
export const DEFAULTS: Record<Mode, Settings> = {
  gameboy: { resolution: 160, pixel: 1, color: 1, dithering: 0.6, brightness: 0, contrast: 1.15, palette: 0 },
  rpg16: { resolution: 256, pixel: 1, color: 1.35, dithering: 0.5, brightness: 0.02, contrast: 1.1, palette: 0 },
  n64: { resolution: 320, pixel: 1, color: 1.1, dithering: 0.2, brightness: 0, contrast: 1.05, palette: 0 },
};
export type Source = HTMLVideoElement | HTMLImageElement;

const VERT = `attribute vec2 p; varying vec2 uv;
void main(){ uv = vec2(p.x + 1.0, 1.0 - p.y) * 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `precision mediump float; varying vec2 uv; uniform sampler2D tex; uniform float brightness, contrast, dithering, color, palette, style; uniform vec2 texel;
float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
const vec3 LUMA = vec3(0.299, 0.587, 0.114);
void main(){
  vec3 src = texture2D(tex, uv).rgb;
  // N64: blend neighbouring samples to soften texture detail.
  if (style > 1.5) src = src * 0.4 + 0.15 * (texture2D(tex, uv + vec2(texel.x, 0.0)).rgb + texture2D(tex, uv - vec2(texel.x, 0.0)).rgb
    + texture2D(tex, uv + vec2(0.0, texel.y)).rgb + texture2D(tex, uv - vec2(0.0, texel.y)).rgb);
  src = (src - 0.5) * contrast + 0.5 + brightness;
  float d = bayer2(0.5 * gl_FragCoord.xy) * 0.25 + bayer2(gl_FragCoord.xy) - 0.47;
  if (style > 0.5) {
    vec3 c = clamp(mix(vec3(dot(src, LUMA)), src, color), 0.0, 1.0);
    if (palette > 1.5) c *= vec3(0.88, 0.96, 1.12); else if (palette > 0.5) c *= vec3(1.12, 1.0, 0.86);
    float steps = style > 1.5 ? 23.0 : 5.0;
    gl_FragColor = vec4(floor(clamp(c + d * dithering / steps, 0.0, 1.0) * steps + 0.5) / steps, 1.0);
    return;
  }
  float l = dot(src, LUMA);
  float s = floor(clamp(l + d * dithering / 3.0, 0.0, 1.0) * 3.0 + 0.5);
  vec3 c = s < 0.5 ? vec3(122,18,48) : s < 1.5 ? vec3(214,51,92) : s < 2.5 ? vec3(244,143,177) : vec3(255,245,248);
  c /= 255.0;
  gl_FragColor = vec4(mix(vec3(dot(c, LUMA)), c, color), 1.0);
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
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  const u = (n: string) => (uniforms[n] ??= gl.getUniformLocation(program, n));

  return {
    draw(source: Source, w: number, h: number, set: Settings, mode: Mode) {
      const width = Math.max(32, Math.round(set.resolution / set.pixel)), height = Math.max(1, Math.round((width * h) / w));
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      let input: TexImageSource = source;
      if (Math.max(w, h) > max) {
        const k = max / Math.max(w, h);
        scratch.width = w * k; scratch.height = h * k;
        scratch.getContext("2d")!.drawImage(source, 0, 0, scratch.width, scratch.height);
        input = scratch;
      }
      gl.viewport(0, 0, width, height);
      const filter = mode === "n64" ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, input);
      gl.uniform1f(u("style"), { gameboy: 0, rpg16: 1, n64: 2 }[mode]);
      gl.uniform2f(u("texel"), 1 / width, 1 / height);
      for (const n of ["brightness", "contrast", "dithering", "color", "palette"] as const) gl.uniform1f(u(n), set[n]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      gl.deleteTexture(texture); gl.deleteBuffer(buffer); shaders.forEach(s => gl.deleteShader(s)); gl.deleteProgram(program);
    },
  };
}
