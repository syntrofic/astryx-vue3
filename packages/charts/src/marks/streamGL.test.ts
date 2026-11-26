// Copyright (c) Meta Platforms, Inc. and affiliates.

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {nextTick} from 'vue';
import {mount} from '@vue/test-utils';
import {Chart} from '../index';
import type {ChartProps} from '../Chart.types';
import type {SeriesContext, SeriesDef} from '../types';
import {streamGL, type StreamGLHandle} from './streamGL';

let resizeCallback: ResizeObserverCallback | undefined;
let frameID = 0;
let frames: Map<number, FrameRequestCallback>;
let getContextSpy: ReturnType<typeof vi.fn>;
let originalGetContext: typeof HTMLCanvasElement.prototype.getContext;
let hadGetScreenCTM = false;

const svgProto = SVGElement.prototype as unknown as {
  getScreenCTM?: () => null;
};

function createFakeGL() {
  const calls = {
    bufferData: [] as {data: ArrayBufferView; usage: number}[],
    clear: 0,
    drawArrays: [] as number[],
    lineWidth: [] as number[],
    uniform1f: [] as number[],
  };
  const gl = {
    drawingBufferWidth: 600,
    drawingBufferHeight: 200,
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892,
    STATIC_DRAW: 0x88e4,
    DYNAMIC_DRAW: 0x88e8,
    COLOR_BUFFER_BIT: 0x4000,
    BLEND: 0x0be2,
    ONE: 1,
    ONE_MINUS_SRC_ALPHA: 0x0303,
    FLOAT: 0x1406,
    LINE_STRIP: 0x0003,
    isContextLost: vi.fn(() => false),
    getExtension: vi.fn(() => null),
    createShader: vi.fn(() => ({})),
    shaderSource: vi.fn(),
    compileShader: vi.fn(),
    getShaderParameter: vi.fn(() => true),
    deleteShader: vi.fn(),
    createProgram: vi.fn(() => ({})),
    attachShader: vi.fn(),
    linkProgram: vi.fn(),
    getProgramParameter: vi.fn(() => true),
    deleteProgram: vi.fn(),
    createBuffer: vi.fn(() => ({})),
    deleteBuffer: vi.fn(),
    getAttribLocation: vi.fn(() => 0),
    getUniformLocation: vi.fn(() => ({})),
    viewport: vi.fn(),
    clearColor: vi.fn(),
    clear: vi.fn(() => {
      calls.clear++;
    }),
    enable: vi.fn(),
    blendFunc: vi.fn(),
    useProgram: vi.fn(),
    bindBuffer: vi.fn(),
    bufferData: vi.fn((_target: number, data: ArrayBufferView, usage: number) => {
      calls.bufferData.push({data, usage});
    }),
    enableVertexAttribArray: vi.fn(),
    vertexAttribPointer: vi.fn(),
    uniform2f: vi.fn(),
    uniform3f: vi.fn(),
    uniform1f: vi.fn((_location: unknown, value: number) => {
      calls.uniform1f.push(value);
    }),
    lineWidth: vi.fn((value: number) => {
      calls.lineWidth.push(value);
    }),
    drawArrays: vi.fn((_mode: number, _first: number, count: number) => {
      calls.drawArrays.push(count);
    }),
  };
  return {gl: gl as unknown as WebGLRenderingContext, calls};
}

beforeEach(() => {
  resizeCallback = undefined;
  frames = new Map();
  frameID = 0;
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: ResizeObserverCallback) {
      resizeCallback = callback;
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frameID++;
    frames.set(frameID, callback);
    return frameID;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames.delete(id);
  });
  originalGetContext = HTMLCanvasElement.prototype.getContext;
  getContextSpy = vi.fn(() => null);
  HTMLCanvasElement.prototype.getContext =
    getContextSpy as unknown as typeof HTMLCanvasElement.prototype.getContext;
  hadGetScreenCTM = 'getScreenCTM' in svgProto;
  if (!hadGetScreenCTM) {
    svgProto.getScreenCTM = () => null;
  }
});

afterEach(() => {
  HTMLCanvasElement.prototype.getContext = originalGetContext;
  if (!hadGetScreenCTM) {
    delete svgProto.getScreenCTM;
  }
  vi.unstubAllGlobals();
});

function flushFrames() {
  const callbacks = [...frames.values()];
  frames.clear();
  for (const callback of callbacks) callback(0);
}

async function reportWidth(width: number) {
  resizeCallback?.(
    [{contentRect: {width}} as unknown as ResizeObserverEntry],
    {} as ResizeObserver,
  );
  await nextTick();
  await nextTick();
}

async function renderChart(
  series: SeriesDef[],
  extraProps: Partial<ChartProps> = {},
  width = 300,
) {
  const wrapper = mount(Chart, {
    attachTo: document.body,
    props: {
      data: [],
      xKey: 'x',
      series,
      height: 100,
      ...extraProps,
    },
  });
  await nextTick();
  await nextTick();
  await reportWidth(width);
  flushFrames();
  return wrapper;
}

describe('streamGL', () => {
  it('creates the dataless series contract used by streaming charts', () => {
    const series = streamGL({color: '#10b981'});
    expect(series.type).toBe('streamGL');
    expect(series.key).toBe('stream');
    expect(series.dataKeys).toEqual([]);
    expect(series.layout).toEqual({});
    expect(series.resolve(undefined as unknown as SeriesContext)).toEqual([]);
  });

  it('exposes push/clear even when WebGL is unavailable', async () => {
    const handleRef: {current: StreamGLHandle | null} = {current: null};
    const wrapper = await renderChart([
      streamGL({color: '#10b981', handleRef}),
    ], {xDomain: [0, 10], yDomain: [0, 10]});

    expect(wrapper.element.querySelector('canvas')).not.toBeNull();
    expect(handleRef.current).not.toBeNull();
    expect(() => {
      handleRef.current?.push(1, 2);
      handleRef.current?.push(2, 4);
      flushFrames();
      handleRef.current?.clear();
    }).not.toThrow();
    expect(getContextSpy.mock.results.every(result => result.value === null)).toBe(true);
    wrapper.unmount();
  });

  it('keeps the newest capacity points in a Float32Array ring', async () => {
    const fake = createFakeGL();
    getContextSpy.mockReturnValue(fake.gl);
    const handleRef: {current: StreamGLHandle | null} = {current: null};
    const options = {
      color: '#10b981',
      bufferSize: 3,
      lineWidth: 5,
      opacity: 0.5,
      handleRef,
    };
    const series = streamGL(options);
    // streamGL captures its options when the series is created, as upstream does.
    options.lineWidth = 9;
    options.opacity = 0.2;
    const wrapper = await renderChart([series], {
      xDomain: [0, 100_000_000],
      yDomain: [0, 10],
      margin: {top: 0, right: 0, bottom: 0, left: 0},
    }, 3000);

    const preciseX = 16_777_217;
    handleRef.current?.push(0, 0);
    handleRef.current?.push(preciseX, 1);
    handleRef.current?.push(20_000_000, 2);
    handleRef.current?.push(30_000_000, 3);
    flushFrames();

    const ringX = new Float32Array([preciseX])[0]!;
    const expectedX = (ringX / 100_000_000) * 3000;
    const upload = fake.calls.bufferData.at(-1);
    expect(upload).toBeDefined();
    expect(upload?.data).toBeInstanceOf(Float32Array);
    const vertices = [...(upload?.data as Float32Array)];
    expect(vertices[0]).toBeCloseTo(expectedX, 4);
    expect(vertices.slice(1)).toEqual([
      90,
      600, 80,
      900, 70,
    ]);
    expect(fake.calls.drawArrays.at(-1)).toBe(3);
    expect(fake.calls.lineWidth.at(-1)).toBe(5);
    expect(fake.calls.uniform1f.at(-1)).toBe(0.5);
    wrapper.unmount();
  });

  it('creates its canvas lazily when a zero-sized plot becomes measurable', async () => {
    const wrapper = await renderChart([
      streamGL({color: '#10b981'}),
    ], {
      xDomain: [0, 10],
      yDomain: [0, 10],
      margin: {top: 0, right: 100, bottom: 0, left: 100},
    }, 100);

    expect(wrapper.element.querySelector('canvas')).toBeNull();

    await reportWidth(300);
    flushFrames();
    expect(wrapper.element.querySelector('canvas')).not.toBeNull();
    wrapper.unmount();
  });
});
