// Copyright (c) Meta Platforms, Inc. and affiliates.
// SYNC: Steps 1-5 match ThreeDChart.project() exactly.
const VERT = `
  attribute vec3 a_position;
  uniform vec2 u_resolution;
  uniform vec2 u_center;
  uniform float u_scale;
  uniform float u_cosAz;
  uniform float u_sinAz;
  uniform float u_cosEl;
  uniform float u_sinEl;
  uniform float u_size;
  varying float v_depth;
  void main() {
    vec3 p = a_position - 0.5;
    float x1 = p.x * u_cosAz + p.z * u_sinAz;
    float z1 = -p.x * u_sinAz + p.z * u_cosAz;
    float y1 = p.y * u_cosEl - z1 * u_sinEl;
    float z2 = p.y * u_sinEl + z1 * u_cosEl;
    float px = u_center.x + x1 * u_scale;
    float py = u_center.y - y1 * u_scale;
    vec2 clip = (vec2(px, py) / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, z2, 1.0);
    v_depth = z2;
    float depthFactor = 0.75 + (z2 + 0.5) * 0.25;
    // Compensate for smoothstep edge erosion (visible at r=0.48, not 0.5)
    // so visible circle matches SVG radius exactly
    gl_PointSize = (u_size * depthFactor) / 0.96;
  }
`;

const FRAG = `
  precision mediump float;
  uniform vec3 u_color;
  uniform float u_opacity;
  varying float v_depth;
  void main() {
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    if (dist > 0.5) discard;
    float edge = 1.0 - smoothstep(0.48, 0.5, dist);
    float depthFactor = 0.75 + (v_depth + 0.5) * 0.25;
    float a = u_opacity * depthFactor * edge;
    // Premultiplied alpha — required for correct compositing over page
    gl_FragColor = vec4(u_color * a, a);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  src: string,
): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) {
    return null;
  }
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const p = gl.createProgram();
  if (!p) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.deleteProgram(p);
    return null;
  }
  return p;
}

