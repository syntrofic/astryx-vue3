// Copyright (c) Meta Platforms, Inc. and affiliates.
import {createProgram, hexToGL, uploadAttribute} from './webgl';

/** Encode a point index as an RGB color (supports up to 16.7M points) */
function indexToColor(i: number): [number, number, number] {
  // Add 1 so index 0 isn't black (which is our clear color)
  const id = i + 1;
  return [
    ((id >> 16) & 0xff) / 255,
    ((id >> 8) & 0xff) / 255,
    (id & 0xff) / 255,
  ];
}

/** Decode an RGB pixel back to a point index. Returns -1 for background. */
function colorToIndex(r: number, g: number, b: number): number {
  if (r === 0 && g === 0 && b === 0) {
    return -1;
  }
  return ((r << 16) | (g << 8) | b) - 1;
}

// Visible pass — normal rendering
const VERT_VIS = `
  attribute vec2 a_position;
  uniform vec2 u_resolution;
  uniform float u_size;
  void main() {
    vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    gl_PointSize = u_size;
  }
`;

const FRAG_VIS = `
  precision mediump float;
  uniform vec3 u_color;
  uniform float u_opacity;
  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    if (dot(coord, coord) > 0.25) discard;
    gl_FragColor = vec4(u_color, u_opacity);
  }
`;

// Pick pass — encode index as color
const VERT_PICK = `
  attribute vec2 a_position;
  attribute vec3 a_pickColor;
  uniform vec2 u_resolution;
  uniform float u_size;
  varying vec3 v_pickColor;
  void main() {
    vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    gl_PointSize = u_size + 4.0; // slightly larger hit area
    v_pickColor = a_pickColor;
  }
`;

const FRAG_PICK = `
  precision mediump float;
  varying vec3 v_pickColor;
  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    if (dot(coord, coord) > 0.25) discard;
    gl_FragColor = vec4(v_pickColor, 1.0);
  }
`;


export function createPickingRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', {alpha: true, premultipliedAlpha: false, antialias: true});
  if (!gl) return null;
  const visible = createProgram(gl, VERT_VIS, FRAG_VIS);
  const picking = createProgram(gl, VERT_PICK, FRAG_PICK);
  const framebuffer = gl.createFramebuffer();
  const texture = gl.createTexture();

  const dispose = () => {
    if (visible) gl.deleteProgram(visible);
    if (picking) gl.deleteProgram(picking);
    if (framebuffer) gl.deleteFramebuffer(framebuffer);
    if (texture) gl.deleteTexture(texture);
  };
  if (!visible || !picking || !framebuffer || !texture) {
    dispose();
    return null;
  }

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  let textureWidth = 0;
  let textureHeight = 0;
  let pickReady = false;
  const pixel = new Uint8Array(4);
  const draw = (points: Float32Array, ids: Float32Array, width: number, height: number, size: number, opacity: number, color: string) => {
    const ratio = canvas.ownerDocument.defaultView?.devicePixelRatio || 1;
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    pickReady = false;
    if (w < 1 || h < 1 || gl.isContextLost()) return;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(visible);
    const visiblePoints = uploadAttribute(gl, visible, 'a_position', points, 2);
    if (visiblePoints) {
      const [r, g, b] = hexToGL(color);
      gl.uniform2f(gl.getUniformLocation(visible, 'u_resolution'), width, height);
      gl.uniform1f(gl.getUniformLocation(visible, 'u_size'), size * ratio);
      gl.uniform1f(gl.getUniformLocation(visible, 'u_opacity'), opacity);
      gl.uniform3f(gl.getUniformLocation(visible, 'u_color'), r, g, b);
      gl.drawArrays(gl.POINTS, 0, points.length / 2);
      gl.deleteBuffer(visiblePoints);
    }

    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (textureWidth !== w || textureHeight !== h) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      textureWidth = w;
      textureHeight = h;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) {
      // Preserve each RGB index byte even where points overlap.
      gl.disable(gl.BLEND);
      gl.disable(gl.DITHER);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(picking);
      const pickPoints = uploadAttribute(gl, picking, 'a_position', points, 2);
      const pickColors = uploadAttribute(gl, picking, 'a_pickColor', ids, 3);
      if (pickPoints && pickColors) {
        gl.uniform2f(gl.getUniformLocation(picking, 'u_resolution'), width, height);
        gl.uniform1f(gl.getUniformLocation(picking, 'u_size'), (size + 4) * ratio);
        gl.drawArrays(gl.POINTS, 0, ids.length / 3);
        pickReady = true;
      }
      if (pickPoints) gl.deleteBuffer(pickPoints);
      if (pickColors) gl.deleteBuffer(pickColors);
      gl.enable(gl.DITHER);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  const pick = (x: number, y: number, width: number, height: number) => {
    if (!pickReady || gl.isContextLost() || !(x >= 0 && y >= 0 && x < width && y < height)) return -1;
    const px = Math.floor(x * textureWidth / width);
    const py = textureHeight - 1 - Math.floor(y * textureHeight / height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return colorToIndex(pixel[0] ?? 0, pixel[1] ?? 0, pixel[2] ?? 0);
  };

  return {draw, pick, dispose};
}

export function createPickColors(count: number) {
  const ids = new Float32Array(Math.min(count, 0xffffff) * 3);
  for (let i = 0; i < ids.length / 3; i++) ids.set(indexToColor(i), i * 3);
  return ids;
}
