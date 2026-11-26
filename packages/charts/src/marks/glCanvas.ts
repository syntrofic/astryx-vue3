// Copyright (c) Meta Platforms, Inc. and affiliates.
import {onBeforeUnmount, onMounted, shallowRef, watch} from 'vue';
import {
  getCanvasDPR, getWebGLContext, loseContext, mountCanvasOverSVG,
  registerContextLossHandlers,
} from './glWebgl';

interface PlotSize {width: number; height: number}
interface GLScene {
  draw(width: number, height: number, dpr: number): void;
  dispose(): void;
}
interface GLCanvasOptions {
  embedded?: boolean;
  supersample?: boolean;
  contextAttributes?: WebGLContextAttributes;
  onContextLost?: () => void;
}

export function useGLCanvas<T extends GLScene>(
  size: () => PlotSize,
  create: (gl: WebGLRenderingContext) => T | undefined,
  {embedded = false, supersample = true, contextAttributes, onContextLost}: GLCanvasOptions = {},
) {
  const marker = shallowRef<SVGGraphicsElement>();
  const host = shallowRef<HTMLElement>();
  let canvas: HTMLCanvasElement | undefined;
  let mounted = false;
  let view: Window | null = null;
  let context: WebGLRenderingContext | null = null;
  let scene: T | undefined;
  let detach: (() => void) | undefined;
  let unregister: (() => void) | undefined;
  let frame: number | undefined;
  let lastWidth = -1;
  let lastHeight = -1;

  function paint() {
    frame = undefined;
    if (!canvas) return;
    const {width, height} = size();
    if (width <= 0 || height <= 0) {
      canvas.style.display = 'none';
      detach?.();
      detach = undefined;
      lastWidth = -1;
      lastHeight = -1;
      return;
    }
    canvas.style.display = embedded ? 'block' : '';
    const dpr = supersample ? getCanvasDPR(view) : view?.devicePixelRatio || 1;
    const bufferWidth = Math.max(1, Math.round(width * dpr));
    const bufferHeight = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== bufferWidth) canvas.width = bufferWidth;
    if (canvas.height !== bufferHeight) canvas.height = bufferHeight;
    canvas.style.width = `${Math.max(0, width)}px`;
    canvas.style.height = `${Math.max(0, height)}px`;
    if (!embedded && marker.value && (lastWidth !== width || lastHeight !== height)) {
      detach?.();
      detach = mountCanvasOverSVG(marker.value, canvas, width, height);
      lastWidth = width;
      lastHeight = height;
    }
    context ??= getWebGLContext(canvas, contextAttributes);
    if (!context || context.isContextLost()) return;
    scene ??= create(context);
    context.viewport(0, 0, context.drawingBufferWidth, context.drawingBufferHeight);
    scene?.draw(width, height, dpr);
  }

  function createCanvas() {
    if (!mounted || canvas) return;
    const anchor = embedded ? host.value : marker.value;
    if (!anchor) return;
    view = anchor.ownerDocument.defaultView;
    canvas = anchor.ownerDocument.createElement('canvas');
    canvas.style.pointerEvents = 'none';
    if (embedded) host.value?.appendChild(canvas);
    unregister = registerContextLossHandlers(canvas, () => {
      cancelPaint();
      scene = undefined;
      onContextLost?.();
    }, schedule);
  }

  function schedule() {
    createCanvas();
    if (canvas && frame === undefined) frame = view?.requestAnimationFrame(paint);
  }

  function cancelPaint() {
    if (frame === undefined) return;
    view?.cancelAnimationFrame(frame);
    frame = undefined;
  }

  function clearFrame() {
    cancelPaint();
    if (!canvas || !context || context.isContextLost()) return;
    context.clearColor(0, 0, 0, 0);
    context.clear(context.COLOR_BUFFER_BIT);
  }

  onMounted(() => {
    mounted = true;
    schedule();
  });

  // A zero-sized stream mark renders no SVG anchor. Once the plot gets a size,
  // the anchor appears in the same render pass that updates these dimensions.
  watch([marker, host, () => size().width, () => size().height], schedule, {flush: 'post'});

  onBeforeUnmount(() => {
    cancelPaint();
    unregister?.();
    scene?.dispose();
    if (context) loseContext(context);
    detach?.();
    canvas?.remove();
    scene = undefined;
    canvas = undefined;
    mounted = false;
  });

  return {marker, host, schedule, clearFrame, scene: () => scene};
}

export function bindAttribute(
  gl: WebGLRenderingContext,
  buffer: WebGLBuffer,
  location: number,
  size: number,
  data: Float32Array,
  usage: number = gl.STATIC_DRAW,
) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
}
