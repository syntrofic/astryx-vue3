// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, defineComponent, h, onBeforeUnmount, onMounted, shallowRef, watch, type PropType, type VNodeChild} from 'vue';
import type {ResolvedPoint, SeriesContext, SeriesDef} from '../types';
import {resolveGLDots, type DotGLOptions} from './dotGL';
import {bindAttribute, useGLCanvas} from './glCanvas';
import {createProgram, hexToGL} from './glWebgl';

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

const VERT_PICK = `
  attribute vec2 a_position;
  attribute vec3 a_pickColor;
  uniform vec2 u_resolution;
  uniform float u_size;
  varying vec3 v_pickColor;
  void main() {
    vec2 clip = (a_position / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
    gl_PointSize = u_size;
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

export interface DotGLInteractiveOptions extends DotGLOptions {
  renderTooltip?: (datum: Record<string, unknown>, index: number) => VNodeChild;
}
const HIT_PADDING = 16;

function locations(gl: WebGLRenderingContext, program: WebGLProgram) {
  return {
    position: gl.getAttribLocation(program, 'a_position'),
    resolution: gl.getUniformLocation(program, 'u_resolution'),
    size: gl.getUniformLocation(program, 'u_size'),
  };
}

function makeVisibleScene(
  gl: WebGLRenderingContext,
  positions: () => Float32Array,
  options: () => DotGLInteractiveOptions,
) {
  const program = createProgram(gl, VERT_VIS, FRAG_VIS);
  const buffer = gl.createBuffer();
  function dispose() {
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
  }
  if (!program || !buffer) {
    dispose();
    return;
  }
  const {position, resolution, size} = locations(gl, program);
  const uniformColor = gl.getUniformLocation(program, 'u_color');
  const uniformOpacity = gl.getUniformLocation(program, 'u_opacity');
  let uploaded: Float32Array | undefined;

  return {
    draw(width: number, height: number, dpr: number) {
      const data = positions();
      const {color, size: diameter = 6, opacity = 0.8} = options();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      if (data !== uploaded) {
        bindAttribute(gl, buffer, position, 2, data);
        uploaded = data;
      }
      gl.uniform2f(resolution, width, height);
      gl.uniform1f(size, diameter * dpr);
      gl.uniform3f(uniformColor, ...hexToGL(color));
      gl.uniform1f(uniformOpacity, opacity);
      gl.drawArrays(gl.POINTS, 0, data.length / 2);
    },
    dispose,
  };
}

function makePickScene(
  gl: WebGLRenderingContext,
  positions: () => Float32Array,
  colors: () => Float32Array,
  diameter: () => number,
) {
  const program = createProgram(gl, VERT_PICK, FRAG_PICK);
  const positionBuffer = gl.createBuffer();
  const colorBuffer = gl.createBuffer();
  const framebuffer = gl.createFramebuffer();
  const texture = gl.createTexture();

  function dispose() {
    gl.deleteProgram(program);
    gl.deleteBuffer(positionBuffer);
    gl.deleteBuffer(colorBuffer);
    gl.deleteFramebuffer(framebuffer);
    gl.deleteTexture(texture);
  }
  if (!program || !positionBuffer || !colorBuffer || !framebuffer || !texture) {
    dispose();
    return;
  }

  const {position, resolution, size} = locations(gl, program);
  const pickColor = gl.getAttribLocation(program, 'a_pickColor');
  let uploaded: Float32Array | undefined;
  let uploadedColors: Float32Array | undefined;
  let frameWidth = 0;
  let frameHeight = 0;
  let frameReady = false;
  let cssWidth = 0;
  let cssHeight = 0;
  let priorSize = NaN;
  let priorDpr = NaN;
  const pixel = new Uint8Array(4);

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  return {
    draw(width: number, height: number, dpr: number) {
      const data = positions();
      const nextColors = colors();
      const pointSize = diameter();
      const pw = gl.drawingBufferWidth;
      const ph = gl.drawingBufferHeight;
      const resize = pw !== frameWidth || ph !== frameHeight;
      const updatePick = uploaded !== data || uploadedColors !== nextColors || resize || pointSize !== priorSize || dpr !== priorDpr
        || cssWidth !== width || cssHeight !== height;
      if (!updatePick) return;

      if (resize) {
        frameWidth = pw;
        frameHeight = ph;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pw, ph, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        frameReady = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }

      if (frameReady) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.disable(gl.BLEND);
        gl.disable(gl.DITHER);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        if (uploaded !== data) {
          bindAttribute(gl, positionBuffer, position, 2, data);
          uploaded = data;
        }
        if (uploadedColors !== nextColors) {
          bindAttribute(gl, colorBuffer, pickColor, 3, nextColors);
          uploadedColors = nextColors;
        }
        gl.uniform2f(resolution, width, height);
        gl.uniform1f(size, (pointSize + HIT_PADDING) * dpr);
        gl.drawArrays(gl.POINTS, 0, data.length / 2);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }

      cssWidth = width;
      cssHeight = height;
      priorSize = pointSize;
      priorDpr = dpr;
    },
    hit(x: number, y: number) {
      if (!frameReady || uploaded !== positions() || gl.isContextLost()) return -1;
      const px = Math.floor(x * priorDpr);
      const row = Math.floor(y * priorDpr);
      if (!Number.isFinite(px) || !Number.isFinite(row) || px < 0 || row < 0 || px >= frameWidth || row >= frameHeight) return -1;
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.readPixels(px, frameHeight - 1 - row, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return ((pixel[0]! << 16) | (pixel[1]! << 8) | pixel[2]!) - 1;
    },
    dispose,
  };
}

function defaultTooltip(datum: Record<string, unknown>, index: number) {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '12px'}}, [
    h('div', {style: {fontWeight: 600, color: 'var(--color-text-primary)'}}, `Point ${index}`),
    ...Object.entries(datum).map(([key, value]) => h('div', {key}, [
      h('span', {style: {color: 'var(--color-text-secondary)'}}, `${key}: `),
      h('span', {style: {fontWeight: 500}}, String(value)),
    ])),
  ]);
}

const DotGLInteractiveCanvas = defineComponent({
  props: {
    points: {type: Array as PropType<ResolvedPoint[]>, required: true},
    ctx: {type: Object as PropType<SeriesContext>, required: true},
    options: {type: Object as PropType<DotGLInteractiveOptions>, required: true},
  },
  setup(props) {
    const hover = shallowRef<{index: number; x: number; y: number}>();
    const pointerArea = shallowRef<SVGRectElement>();
    const positions = computed(() => {
      const data = new Float32Array(props.points.length * 2);
      props.points.forEach((point, index) => {
        data[index * 2] = point.px;
        data[index * 2 + 1] = point.py;
      });
      return data;
    });
    const pickColors = computed(() => {
      const count = props.points.length;
      const data = new Float32Array(count * 3);
      for (let index = 0; index < count; index++) {
        const id = index + 1;
        data[index * 3] = ((id >> 16) & 255) / 255;
        data[index * 3 + 1] = ((id >> 8) & 255) / 255;
        data[index * 3 + 2] = (id & 255) / 255;
      }
      return data;
    });
    const visible = useGLCanvas(
      () => props.ctx,
      gl => makeVisibleScene(gl, () => positions.value, () => props.options),
      {
        embedded: true,
        supersample: false,
        contextAttributes: {alpha: true, premultipliedAlpha: false, antialias: true},
        onContextLost: clear,
      },
    );
    const picking = useGLCanvas(
      () => props.ctx,
      gl => makePickScene(gl, () => positions.value, () => pickColors.value, () => props.options.size ?? 6),
      {
        embedded: true,
        supersample: false,
        contextAttributes: {alpha: false, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true},
        onContextLost: clear,
      },
    );
    watch(() => [props.points, props.ctx, props.options.color, props.options.size, props.options.opacity], () => {
      clear();
      visible.schedule();
      picking.schedule();
    }, {flush: 'post'});

    function clear() {
      hover.value = undefined;
    }

    function move(event: MouseEvent) {
      const inverse = pointerArea.value?.getScreenCTM()?.inverse();
      if (!svg || !inverse) return;
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      const {x, y} = point.matrixTransform(inverse);
      if (x < 0 || y < 0 || x >= props.ctx.width || y >= props.ctx.height) {
        clear();
        return;
      }
      const index = picking.scene()?.hit(x, y) ?? -1;
      hover.value = index >= 0 ? {index, x, y} : undefined;
    }

    let svg: SVGSVGElement | null | undefined;
    onMounted(() => {
      svg = pointerArea.value?.ownerSVGElement;
      // Chart's transparent overlay is a sibling of the series, so listen on
      // the shared SVG and use the rect only as a plot coordinate reference.
      svg?.addEventListener('mousemove', move, true);
      svg?.addEventListener('mouseleave', clear);
      svg?.addEventListener('pointercancel', clear);
    });
    onBeforeUnmount(() => {
      svg?.removeEventListener('mousemove', move, true);
      svg?.removeEventListener('mouseleave', clear);
      svg?.removeEventListener('pointercancel', clear);
    });

    return () => {
      const {width, height, data} = props.ctx;
      const {color, size = 6, renderTooltip} = props.options;
      const active = hover.value;
      const point = active && props.points[active.index];
      const datum = point && data[point.dataIndex];
      return h('g', [
        h('foreignObject', {x: 0, y: 0, width, height, style: {overflow: 'hidden'}, 'aria-hidden': 'true'}, [
          h('div', {ref: visible.host, style: {width: `${width}px`, height: `${height}px`}}),
        ]),
        h('foreignObject', {x: 0, y: 0, width: 0, height: 0, style: {overflow: 'hidden'}, 'aria-hidden': 'true'}, [
          h('div', {ref: picking.host, style: {display: 'none'}}),
        ]),
        h('rect', {
          ref: pointerArea, x: 0, y: 0, width, height, fill: 'transparent', 'pointer-events': 'none',
        }),
        active && point && datum ? h('g', {'pointer-events': 'none'}, [
          h('circle', {cx: point.px, cy: point.py, r: size / 2 + 7, fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-opacity': 0.35}),
          h('circle', {cx: point.px, cy: point.py, r: size / 2 + 2.5, fill: color, stroke: 'var(--color-background-body, #fff)', 'stroke-width': 2}),
        ]) : null,
        active && point && datum ? h('foreignObject', {
          x: active.x + 12, y: Math.max(0, active.y - 40), width: 200, height: 120,
          'pointer-events': 'none', style: {overflow: 'visible'},
        }, [h('div', {style: {
          background: 'var(--color-background-popover)', border: '1px solid var(--color-border)',
          borderRadius: '8px', padding: '8px 12px', boxShadow: 'var(--shadow-med)',
          whiteSpace: 'nowrap', width: 'fit-content',
        }}, [renderTooltip ? renderTooltip(datum, point.dataIndex) : defaultTooltip(datum, point.dataIndex)])]) : null,
      ]);
    };
  },
});

export function dotGLInteractive(dataKey: string, options: DotGLInteractiveOptions): SeriesDef {
  return {
    type: 'dotGLInteractive',
    key: dataKey,
    dataKeys: [dataKey],
    layout: {},
    resolve: (ctx) => resolveGLDots(ctx, dataKey),
    render: (points, ctx) => h(DotGLInteractiveCanvas, {points, ctx, options}),
  };
}
