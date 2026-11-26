// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file VegaChart.test.ts
 * @input Uses vitest, @vue/test-utils, VegaChart, mocked vega + vega-lite
 * @output Functional tests for the VegaChart View lifecycle and error contract
 * @position Colocated test for VegaChart.vue
 */

import {beforeEach, afterEach, describe, expect, it, vi} from 'vitest';
import {nextTick, reactive, ref} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import VegaChart from './VegaChart.vue';
import type {AnySpec} from './types';

const {parseMock, compileMock, views, FakeView} = vi.hoisted(() => {
  /**
   * Stand-in for vega's View. Records constructor args and lifecycle calls,
   * and exposes a manually controlled runAsync() promise so tests decide
   * when (and how) each run settles.
   */
  class FakeView {
    runtime: unknown;
    options: Record<string, unknown>;
    runPromise: Promise<void>;
    resolveRun!: () => void;
    rejectRun!: (err: unknown) => void;
    data = vi.fn().mockReturnThis();
    finalize = vi.fn();
    runAsync = vi.fn(() => this.runPromise);

    constructor(runtime: unknown, options: Record<string, unknown>) {
      this.runtime = runtime;
      this.options = options;
      this.runPromise = new Promise<void>((resolve, reject) => {
        this.resolveRun = resolve;
        this.rejectRun = reject;
      });
      views.push(this);
    }
  }

  const views: FakeView[] = [];
  const parseMock = vi.fn((spec: unknown) => ({runtimeFor: spec}));
  const compileMock = vi.fn((spec: unknown) => ({spec: {compiledFrom: spec}}));
  return {parseMock, compileMock, views, FakeView};
});

vi.mock('vega', () => ({parse: parseMock, View: FakeView}));
vi.mock('vega-lite', () => ({compile: compileMock}));

const VEGA_LITE_SPEC = {
  $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
  mark: 'bar',
} as unknown as AnySpec;

const VEGA_SPEC = {
  $schema: 'https://vega.github.io/schema/vega/v6.json',
  marks: [],
} as unknown as AnySpec;

type Mounted = VueWrapper;

async function flush() {
  await nextTick();
  await nextTick();
}

async function renderChart(
  props: Record<string, unknown>,
  attrs: Record<string, unknown> = {},
): Promise<Mounted> {
  const wrapper = mount(VegaChart, {
    attachTo: document.body,
    props: props as never,
    attrs,
  });
  await flush();
  return wrapper;
}

function viewAt(index: number): InstanceType<typeof FakeView> {
  const view = views[index];
  if (!view) {
    throw new Error(`Expected Vega View ${index} to exist`);
  }
  return view;
}

async function settleRun() {
  await Promise.resolve();
  await nextTick();
}

beforeEach(() => {
  vi.clearAllMocks();
  views.length = 0;
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('VegaChart', () => {
  describe('spec handling', () => {
    it('compiles vega-lite specs with compileOptions and parses the compiled output', async () => {
      const compileOptions = {config: {background: 'red'}};
      const wrapper = await renderChart({spec: VEGA_LITE_SPEC, compileOptions});

      expect(compileMock).toHaveBeenCalledTimes(1);
      expect(compileMock).toHaveBeenCalledWith(VEGA_LITE_SPEC, compileOptions);
      const compiled = (compileMock.mock.results[0]?.value as {spec: unknown}).spec;
      expect(parseMock).toHaveBeenCalledTimes(1);
      expect(parseMock.mock.calls[0]?.[0]).toBe(compiled);
      wrapper.unmount();
    });

    it('renders plain vega specs directly without invoking the vega-lite compiler', async () => {
      const wrapper = await renderChart({spec: VEGA_SPEC});

      expect(compileMock).not.toHaveBeenCalled();
      expect(parseMock).toHaveBeenCalledTimes(1);
      expect(parseMock.mock.calls[0]?.[0]).toBe(VEGA_SPEC);
      expect(views).toHaveLength(1);
      expect(viewAt(0).data).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it('forwards parseConfig and parseOptions to vega.parse', async () => {
      const parseConfig = {background: '#1a1a1a'};
      const parseOptions = {ast: true};
      const wrapper = await renderChart({spec: VEGA_SPEC, parseConfig, parseOptions});

      expect(parseMock).toHaveBeenCalledWith(VEGA_SPEC, parseConfig, parseOptions);
      wrapper.unmount();
    });
  });

  describe('View construction', () => {
    it('constructs the View from the parsed runtime with hover on and the rendered div as container', async () => {
      const wrapper = await renderChart({spec: VEGA_SPEC});

      expect(views).toHaveLength(1);
      expect(viewAt(0).runtime).toBe(parseMock.mock.results[0]?.value);
      expect(viewAt(0).options).toEqual({
        hover: true,
        container: wrapper.element,
      });
      wrapper.unmount();
    });

    it('lets viewOptions override the hover default while the container stays injected', async () => {
      const wrapper = await renderChart({
        spec: VEGA_SPEC,
        viewOptions: {hover: false, logLevel: 2},
      });

      expect(viewAt(0).options).toEqual({
        hover: false,
        logLevel: 2,
        container: wrapper.element,
      });
      wrapper.unmount();
    });

    it('loads each named dataset via view.data before the first run', async () => {
      const table = [{a: 'A', b: 28}];
      const other = [{x: 1}];
      const wrapper = await renderChart({spec: VEGA_SPEC, data: {table, other}});

      const view = viewAt(0);
      expect(view.data).toHaveBeenCalledTimes(2);
      expect(view.data).toHaveBeenCalledWith('table', table);
      expect(view.data).toHaveBeenCalledWith('other', other);
      expect(Math.max(...view.data.mock.invocationCallOrder)).toBeLessThan(
        view.runAsync.mock.invocationCallOrder[0]!,
      );
      wrapper.unmount();
    });

    it('tears down the old View and builds a new one when the spec changes', async () => {
      const wrapper = await renderChart({spec: VEGA_SPEC});
      expect(views).toHaveLength(1);

      await wrapper.setProps({
        spec: {...VEGA_SPEC, background: 'red'} as unknown as AnySpec,
      } as never);
      await flush();

      expect(views).toHaveLength(2);
      expect(viewAt(0).finalize).toHaveBeenCalledTimes(1);
      expect(viewAt(1).finalize).not.toHaveBeenCalled();
      expect(parseMock).toHaveBeenCalledTimes(2);
      wrapper.unmount();
    });
  });

  // The View is the expensive thing this component owns, and rebuilding it
  // throws away the chart's zoom, hover, and signal state. So a rebuild
  // follows a change of value, not a change of object identity.
  describe('View rebuild policy', () => {
    it('keeps the View when a re-render passes an equal spec object', async () => {
      const wrapper = await renderChart({spec: VEGA_SPEC});

      await wrapper.setProps({spec: {...VEGA_SPEC}} as never);
      await flush();

      expect(views).toHaveLength(1);
      expect(viewAt(0).finalize).not.toHaveBeenCalled();
      expect(parseMock).toHaveBeenCalledTimes(1);
      wrapper.unmount();
    });

    it('keeps the View when a re-render passes an equal options object', async () => {
      const wrapper = await renderChart({
        spec: VEGA_SPEC,
        viewOptions: {renderer: 'canvas'},
      });

      await wrapper.setProps({
        spec: VEGA_SPEC,
        viewOptions: {renderer: 'canvas'},
      } as never);
      await flush();

      expect(views).toHaveLength(1);
      wrapper.unmount();
    });

    it('rebuilds when an options value actually changes', async () => {
      const wrapper = await renderChart({
        spec: VEGA_SPEC,
        viewOptions: {renderer: 'canvas'},
      });

      await wrapper.setProps({viewOptions: {renderer: 'svg'}} as never);
      await flush();

      expect(views).toHaveLength(2);
      expect(viewAt(1).options).toMatchObject({renderer: 'svg'});
      wrapper.unmount();
    });

    it('rebuilds when a function inside the options changes identity', async () => {
      const wrapper = await renderChart({
        spec: VEGA_SPEC,
        viewOptions: {tooltip: () => {}},
      });

      await wrapper.setProps({viewOptions: {tooltip: () => {}}} as never);
      await flush();

      expect(views).toHaveLength(2);
      wrapper.unmount();
    });

    it('rebuilds when a nested object shared across renders is mutated', async () => {
      const encoding = {x: {field: 'a', type: 'ordinal'}};
      const specWith = () =>
        ({
          $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
          mark: 'bar',
          encoding,
        }) as unknown as AnySpec;
      const wrapper = await renderChart({spec: specWith()});
      expect(views).toHaveLength(1);

      encoding.x.field = 'b';
      await wrapper.setProps({spec: specWith()} as never);
      await flush();

      expect(views).toHaveLength(2);
      expect(viewAt(0).finalize).toHaveBeenCalledTimes(1);
      expect(compileMock.mock.calls[1]?.[0]).toMatchObject({
        encoding: {x: {field: 'b'}},
      });
      wrapper.unmount();
    });

    it('rebuilds when a reactive spec object is mutated in place', async () => {
      const spec = reactive({
        $schema: 'https://vega.github.io/schema/vega/v6.json',
        marks: [] as unknown[],
      }) as unknown as AnySpec;
      const wrapper = await renderChart({spec});

      (spec as unknown as {marks: unknown[]}).marks.push({type: 'rect'});
      await flush();

      expect(views).toHaveLength(2);
      wrapper.unmount();
    });

    it('hands Vega the caller’s own spec object, not a copy', async () => {
      const wrapper = await renderChart({spec: VEGA_SPEC});

      expect(parseMock.mock.calls[0]?.[0]).toBe(VEGA_SPEC);
      wrapper.unmount();
    });

    describe('inputs the comparison cannot copy', () => {
      function nest(depth: number): Record<string, unknown> {
        let node: Record<string, unknown> = {leaf: 'a'};
        for (let index = 0; index < depth; index++) {
          node = {node};
        }
        return node;
      }

      function cyclicSpec(): AnySpec {
        const spec: Record<string, unknown> = {
          $schema: 'https://vega.github.io/schema/vega/v6.json',
          marks: [],
        };
        spec.self = spec;
        return spec as unknown as AnySpec;
      }

      it('mounts a cyclic spec and builds exactly one View', async () => {
        const wrapper = await renderChart({spec: cyclicSpec()});

        expect(views).toHaveLength(1);
        wrapper.unmount();
      });

      it('keeps the View across re-renders of the same cyclic spec', async () => {
        const spec = cyclicSpec();
        const wrapper = await renderChart({spec});

        await wrapper.setProps({spec} as never);
        await flush();
        await wrapper.setProps({spec} as never);
        await flush();

        expect(views).toHaveLength(1);
        expect(viewAt(0).finalize).not.toHaveBeenCalled();
        wrapper.unmount();
      });

      it('rebuilds exactly once when the cyclic spec is replaced', async () => {
        const wrapper = await renderChart({spec: cyclicSpec()});
        const replacement = cyclicSpec();

        await wrapper.setProps({spec: replacement} as never);
        await flush();
        await wrapper.setProps({spec: replacement} as never);
        await flush();

        expect(views).toHaveLength(2);
        expect(viewAt(0).finalize).toHaveBeenCalledTimes(1);
        wrapper.unmount();
      });

      it('mounts a spec nested past the depth bound and keeps its View', async () => {
        const spec = {
          $schema: 'https://vega.github.io/schema/vega/v6.json',
          deep: nest(150),
        } as unknown as AnySpec;

        const wrapper = await renderChart({spec});
        await wrapper.setProps({spec} as never);
        await flush();

        expect(views).toHaveLength(1);
        wrapper.unmount();
      });

      it('still rebuilds on a shallow reactive change beside a cycle', async () => {
        const spec = reactive<Record<string, unknown>>({
          $schema: 'https://vega.github.io/schema/vega/v6.json',
          background: 'red',
        });
        spec.self = spec;
        const wrapper = await renderChart({spec: spec as unknown as AnySpec});

        spec.background = 'blue';
        await flush();

        expect(views).toHaveLength(2);
        wrapper.unmount();
      });
    });

    it('keeps the View when only data changes', async () => {
      const wrapper = await renderChart({
        spec: VEGA_SPEC,
        data: {table: [{a: 1}]},
      });
      expect(viewAt(0).data).toHaveBeenCalledTimes(1);

      await wrapper.setProps({
        spec: VEGA_SPEC,
        data: {table: [{a: 2}]},
      } as never);
      await flush();

      expect(views).toHaveLength(1);
      expect(viewAt(0).finalize).not.toHaveBeenCalled();
      expect(viewAt(0).data).toHaveBeenCalledTimes(1);
      expect(viewAt(0).data).toHaveBeenCalledWith('table', [{a: 1}]);
      wrapper.unmount();
    });

    it('loads the current data when something else rebuilds the View', async () => {
      const wrapper = await renderChart({
        spec: VEGA_SPEC,
        data: {table: [{a: 1}]},
      });

      await wrapper.setProps({
        spec: {...VEGA_SPEC, background: 'red'} as unknown as AnySpec,
        data: {table: [{a: 2}]},
      } as never);
      await flush();

      expect(views).toHaveLength(2);
      expect(viewAt(1).data).toHaveBeenCalledWith('table', [{a: 2}]);
      wrapper.unmount();
    });
  });

  describe('error contract', () => {
    it('reports an unrecognized $schema through onError without constructing a View', async () => {
      const onError = vi.fn();
      const badSpec = {$schema: 'https://example.com/nope.json'} as AnySpec;
      const wrapper = await renderChart({spec: badSpec, onError});

      expect(onError).toHaveBeenCalledTimes(1);
      const error = onError.mock.calls[0]?.[0] as Error;
      expect(error).toBeInstanceOf(Error);
      expect(error.message).toContain('Unrecognized $schema URL');
      expect(compileMock).not.toHaveBeenCalled();
      expect(parseMock).not.toHaveBeenCalled();
      expect(views).toHaveLength(0);
      expect((wrapper.element as HTMLElement).tagName).toBe('DIV');
      wrapper.unmount();
    });

    it('routes a synchronous compile failure to onError without constructing a View', async () => {
      const onError = vi.fn();
      const boom = new Error('compile exploded');
      compileMock.mockImplementationOnce(() => {
        throw boom;
      });
      const wrapper = await renderChart({spec: VEGA_LITE_SPEC, onError});

      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError).toHaveBeenCalledWith(boom);
      expect(views).toHaveLength(0);
      wrapper.unmount();
    });

    it('routes a rejected runAsync to onError and suppresses onReady', async () => {
      const onReady = vi.fn();
      const onError = vi.fn();
      const wrapper = await renderChart({spec: VEGA_SPEC, onReady, onError});

      const failure = new Error('render failed');
      viewAt(0).rejectRun(failure);
      await settleRun();

      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError).toHaveBeenCalledWith(failure);
      expect(onReady).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it('wraps non-Error rejection values in an Error before calling onError', async () => {
      const onError = vi.fn();
      const wrapper = await renderChart({spec: VEGA_SPEC, onError});

      viewAt(0).rejectRun('oops');
      await settleRun();

      expect(onError).toHaveBeenCalledTimes(1);
      const error = onError.mock.calls[0]?.[0] as Error;
      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe('oops');
      wrapper.unmount();
    });

    it('suppresses onError for rejections that settle after unmount', async () => {
      const onError = vi.fn();
      const wrapper = await renderChart({spec: VEGA_SPEC, onError});

      wrapper.unmount();
      viewAt(0).rejectRun(new Error('too late'));
      await settleRun();

      expect(onError).not.toHaveBeenCalled();
    });
  });

  describe('ready + teardown lifecycle', () => {
    it('calls onReady with the live View once runAsync resolves', async () => {
      const onReady = vi.fn();
      const wrapper = await renderChart({spec: VEGA_SPEC, onReady});

      expect(onReady).not.toHaveBeenCalled();
      viewAt(0).resolveRun();
      await settleRun();

      expect(onReady).toHaveBeenCalledTimes(1);
      expect(onReady).toHaveBeenCalledWith(viewAt(0));
      wrapper.unmount();
    });

    it('invokes the latest onReady identity without rebuilding the View', async () => {
      const first = vi.fn();
      const second = vi.fn();
      const wrapper = await renderChart({spec: VEGA_SPEC, onReady: first});
      await wrapper.setProps({onReady: second} as never);
      await flush();

      expect(views).toHaveLength(1);
      viewAt(0).resolveRun();
      await settleRun();

      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
      expect(second).toHaveBeenCalledWith(viewAt(0));
      wrapper.unmount();
    });

    it('finalizes the View on unmount after a completed run', async () => {
      const wrapper = await renderChart({spec: VEGA_SPEC});
      viewAt(0).resolveRun();
      await settleRun();
      expect(viewAt(0).finalize).not.toHaveBeenCalled();

      wrapper.unmount();

      expect(viewAt(0).finalize).toHaveBeenCalledTimes(1);
    });

    it('finalizes again when a cancelled run settles, and never fires onReady', async () => {
      const onReady = vi.fn();
      const wrapper = await renderChart({spec: VEGA_SPEC, onReady});

      wrapper.unmount();
      expect(viewAt(0).finalize).toHaveBeenCalledTimes(1);

      viewAt(0).resolveRun();
      await settleRun();

      // Matches the upstream cancellation path: cleanup finalizes at once,
      // and the cancelled-run branch finalizes again after the run settles.
      expect(viewAt(0).finalize).toHaveBeenCalledTimes(2);
      expect(onReady).not.toHaveBeenCalled();
    });
  });

  describe('container div', () => {
    it('renders a single div and lands className, style, and rest props on it', async () => {
      const wrapper = await renderChart(
        {spec: VEGA_SPEC, className: 'chart'},
        {style: 'width: 100px;', id: 'viz', 'aria-label': 'Sales chart'},
      );

      const div = wrapper.element as HTMLElement;
      expect(div.tagName).toBe('DIV');
      expect(div.classList.contains('chart')).toBe(true);
      expect(div.style.width).toBe('100px');
      expect(div.getAttribute('id')).toBe('viz');
      expect(div.getAttribute('aria-label')).toBe('Sales chart');
      wrapper.unmount();
    });

    it('forwards function, Vue ref, and current-object container refs', async () => {
      const seen: Array<HTMLDivElement | null> = [];
      const first = await renderChart({
        spec: VEGA_SPEC,
        containerRef: (node: HTMLDivElement | null) => void seen.push(node),
      });
      expect(seen).toEqual([first.element]);
      first.unmount();
      expect(seen[1]).toBeNull();

      const objectRef = {current: null as HTMLDivElement | null};
      const second = await renderChart({spec: VEGA_SPEC, containerRef: objectRef});
      expect(objectRef.current).toBe(second.element);
      second.unmount();
      expect(objectRef.current).toBeNull();

      const vueRef = ref<HTMLDivElement | null>(null);
      const third = await renderChart({spec: VEGA_SPEC, containerRef: vueRef});
      expect(vueRef.value).toBe(third.element);
      third.unmount();
      expect(vueRef.value).toBeNull();
    });
  });
});
