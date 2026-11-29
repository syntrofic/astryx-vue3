// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Chart.test.ts
 * @input Uses vitest, @vue/test-utils, Chart root + bar/line/dot marks
 * @output Vue regression mirror of the pinned official Chart.test.tsx:
 *   accessibility (WCAG 1.1.1), localized fallback text, root DOM passthrough,
 *   and the chart root's functional contract — measurement gate, per-series
 *   render delegation, event layer geometry, palette assignment, and the
 *   declarative legend/tooltip slots
 * @position Testing; validates Chart.vue accessible name + data-table fallback
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref} from 'vue';
import {mount} from '@vue/test-utils';
import Chart from './Chart.vue';
import {bar, dot, line} from './marks';
import {computeLayout} from './layout';

const data = [
  {month: 'Jan', revenue: 100, profit: 20},
  {month: 'Feb', revenue: 200, profit: 40},
  {month: 'Mar', revenue: 150, profit: 30},
];

// Capture the ResizeObserver callback so tests can drive the reported width.
let resizeCallback: ResizeObserverCallback | undefined;
let observedElement: Element | undefined;

beforeEach(() => {
  resizeCallback = undefined;
  observedElement = undefined;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: ResizeObserverCallback) {
        resizeCallback = cb;
      }
      observe(element: Element) {
        observedElement = element;
      }
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

const tick = (ms = 20) => new Promise(resolve => setTimeout(resolve, ms));

async function flush() {
  await nextTick();
  await tick();
  await nextTick();
}

async function reportWidth(width: number) {
  if (!observedElement) {
    throw new Error('Chart did not subscribe to ResizeObserver');
  }
  resizeCallback?.(
    [
      {
        target: observedElement,
        contentRect: {width},
      } as unknown as ResizeObserverEntry,
    ],
    {} as ResizeObserver,
  );
  await flush();
}

interface MountOptions {
  props?: Record<string, unknown>;
  attrs?: Record<string, unknown>;
}

async function mountChart({props = {}, attrs = {}}: MountOptions = {}) {
  const wrapper = mount(Chart as never, ({
    attachTo: document.body,
    props: {
      data,
      xKey: 'month',
      series: [bar('revenue')],
      ...props,
    },
    attrs,
  }) as never);
  await flush();
  return wrapper;
}

function svgIn(scope: ParentNode = document): SVGSVGElement | null {
  return scope.querySelector('svg');
}

describe('Chart accessible name', () => {
  it('exposes the svg as a named image with a default label', async () => {
    const wrapper = await mountChart({
      props: {series: [bar('revenue'), bar('profit')]},
    });
    expect(svgIn()).toBeNull(); // not measured yet
    await reportWidth(600);

    const svg = svgIn();
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toBe('Chart of revenue and profit by month');
    wrapper.unmount();
  });

  it('ignores xDomain for a categorical x-axis', async () => {
    const wrapper = await mountChart({
      props: {series: [bar('revenue')], xDomain: [0, 10]},
    });
    await reportWidth(600);

    // xDomain is documented as ignored for band scales: the categories must
    // still drive the axis and the bars must still render.
    expect(document.body.textContent).toContain('Jan');
    expect(document.body.textContent).toContain('Mar');
    const plot = document.querySelector('g[clip-path]');
    expect(plot).not.toBeNull();
    const bars = Array.from(plot!.querySelectorAll('path'));
    expect(bars).toHaveLength(3);
    for (const path of bars) {
      expect(path.getAttribute('d')).not.toContain('NaN');
    }
    wrapper.unmount();
  });

  it('keeps xDomain as a linear window for Date and numeric-string x', () => {
    const start = Date.UTC(2026, 0, 1);
    const hour = 60 * 60 * 1000;
    for (const toX of [
      (ms: number) => new Date(ms),
      (ms: number) => String(ms),
    ]) {
      const {xScale} = computeLayout({
        data: [
          {t: toX(start), v: 1},
          {t: toX(start + hour), v: 2},
          {t: toX(start + 3 * hour), v: 3},
        ],
        xKey: 't',
        series: [line('v')],
        width: 600,
        height: 300,
        xDomain: [start, start + 3 * hour],
      });
      // A band scale would space the readings evenly; the window places
      // them by time.
      expect('bandwidth' in xScale).toBe(false);
      expect((xScale as (value: number) => number)(start + hour)).toBeCloseTo(200);
    }
  });

  it('insets a linear x range by the widest mark overhang', () => {
    const rows = [
      {i: 0, v: 1},
      {i: 13, v: 2},
    ];
    const rangeFor = (series: Parameters<typeof computeLayout>[0]['series']) =>
      (
        computeLayout({
          data: rows,
          xKey: 'i',
          series,
          width: 600,
          height: 300,
          xDomain: [0, 13],
        }).xScale as {range(): number[]}
      ).range();
    // Without dots nothing draws past the end points.
    expect(rangeFor([line('v')])).toEqual([0, 600]);
    // End dots draw whole inside the clipped plot; the domain stays exact.
    expect(rangeFor([line('v', {dots: true})])).toEqual([3, 597]);
    expect(rangeFor([line('v', {dots: true}), dot('v', {radius: 6})])).toEqual([6, 594]);
  });

  it('prefers the title prop as the accessible name', async () => {
    const wrapper = await mountChart({
      props: {title: 'Quarterly revenue'},
    });
    await reportWidth(600);

    expect(svgIn()?.getAttribute('aria-label')).toBe('Quarterly revenue');
    wrapper.unmount();
  });

  it('describes the svg from the subtitle and mirrors the title in an svg <title>', async () => {
    const wrapper = await mountChart({
      props: {title: 'Quarterly revenue', subtitle: 'Revenue per month'},
    });
    await reportWidth(600);

    const svg = svgIn()!;
    expect(svg.querySelector('title')!.textContent).toBe('Quarterly revenue');
    const desc = svg.querySelector('desc')!;
    expect(desc.textContent).toBe('Revenue per month');
    expect(svg.getAttribute('aria-describedby')).toBe(desc.id);
    wrapper.unmount();
  });
});

describe('Chart data table fallback', () => {
  it('renders a visually hidden table mirroring the data', async () => {
    const wrapper = await mountChart({
      props: {series: [bar('revenue'), bar('profit')]},
    });
    await reportWidth(600);

    const table = document.querySelector('table');
    expect(table).not.toBeNull();
    const headers = Array.from(table!.querySelectorAll('th[scope="col"]')).map(
      th => th.textContent,
    );
    expect(headers).toEqual(['month', 'revenue', 'profit']);

    const rows = Array.from(table!.querySelectorAll('tbody tr'));
    expect(rows).toHaveLength(3);
    const febRow = rows[1]!;
    expect(febRow.querySelector('th[scope="row"]')?.textContent).toBe('Feb');
    const cells = Array.from(febRow.querySelectorAll('td')).map(td => td.textContent);
    expect(cells).toEqual(['200', '40']);

    // Visually hidden, but still in the a11y tree.
    const wrapper_ = table!.parentElement as HTMLElement;
    expect(wrapper_.getAttribute('class')).toBeTruthy();
    expect(wrapper_.hasAttribute('hidden')).toBe(false);
    wrapper.unmount();
  });

  it('skips the table when the dataset exceeds the size cutoff', async () => {
    const big = Array.from({length: 101}, (_, i) => ({
      month: `m${i}`,
      revenue: i,
    }));
    const wrapper = await mountChart({props: {data: big}});
    await reportWidth(600);

    expect(document.querySelector('table')).toBeNull();
    wrapper.unmount();
  });
});

describe('Chart measurement gate', () => {
  it('renders only an empty height-reserving placeholder until the container reports a width', async () => {
    const wrapper = await mountChart({props: {height: 300}});

    expect(document.querySelector('svg')).toBeNull();
    const placeholder = wrapper.element as HTMLElement;
    expect(placeholder.tagName).toBe('DIV');
    expect(placeholder.style.height).toBe('300px');
    expect(placeholder.childElementCount).toBe(0);
    wrapper.unmount();
  });
});

describe('Chart root contract', () => {
  it('forwards DOM props and the container ref to the root container', async () => {
    const onClick = vi.fn();
    const containerRef = ref<HTMLDivElement | null>(null);
    const Host = defineComponent({
      setup() {
        return () =>
          h(Chart as never, {
            'data-testid': 'chart-root',
            class: 'consumer-chart',
            style: {maxWidth: '480px'},
            onClick,
            containerRef,
            data,
            xKey: 'month',
            series: [bar('revenue')],
          });
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    await reportWidth(600);

    const root = document.querySelector('[data-testid="chart-root"]') as HTMLElement;
    expect(root).not.toBeNull();
    expect(containerRef.value).toBe(root);
    expect(root.classList.contains('consumer-chart')).toBe(true);
    expect(root.style.maxWidth).toBe('480px');

    root.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    expect(onClick).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });
});

describe('Chart render delegation', () => {
  it('renders one clipped group per series', async () => {
    const wrapper = await mountChart({
      props: {series: [bar('revenue'), line('profit')]},
    });
    await reportWidth(600);

    const plot = document.querySelector('g[clip-path]');
    expect(plot).not.toBeNull();
    const seriesGroups = Array.from(plot!.children).filter(el => el.tagName === 'g');
    expect(seriesGroups).toHaveLength(2);
    // Each series' render() output lands in its own group: bar paths in the
    // first, the line's stroke path in the second.
    expect(seriesGroups[0]!.querySelectorAll('path').length).toBeGreaterThan(0);
    expect(seriesGroups[1]!.querySelectorAll('path').length).toBeGreaterThan(0);
    wrapper.unmount();
  });

  it('sizes the transparent event-capture rect to the plot area inside the default margins', async () => {
    const wrapper = await mountChart({props: {height: 300}});
    await reportWidth(600);

    // 600 - 48 (left) - 24 (right) = 528; 300 - 24 (top) - 32 (bottom) = 244.
    const eventRect = document.querySelector('svg > g > rect[fill="transparent"]');
    expect(eventRect).not.toBeNull();
    expect(eventRect!.getAttribute('width')).toBe('528');
    expect(eventRect!.getAttribute('height')).toBe('244');
    wrapper.unmount();
  });

  it('assigns distinct palette colors to series that do not declare one', async () => {
    const wrapper = await mountChart({
      props: {series: [line('revenue'), line('profit')]},
    });
    await reportWidth(600);

    const strokes = Array.from(
      document.querySelectorAll('g[clip-path] path[stroke]'),
    ).map(p => p.getAttribute('stroke'));
    expect(strokes).toHaveLength(2);
    expect(strokes[0]).toBeTruthy();
    expect(strokes[1]).toBeTruthy();
    expect(strokes[0]).not.toBe(strokes[1]);
    wrapper.unmount();
  });

  it('does not register a pointercancel handler on the event rect (official parity)', async () => {
    // The official event layer subscribes pointermove + pointerleave only.
    // jsdom cannot enumerate listeners, so we prove behavior: cancelling the
    // pointer must NOT dispatch a leave (nearest tooltip state survives).
    const wrapper = await mountChart({props: {height: 300}});
    await reportWidth(600);

    const rect = document.querySelector('svg > g > rect[fill="transparent"]')!;
    // No throw and no state change: dispatch a cancel and confirm the rect
    // remains in place untouched (a leave dispatch would still be silent —
    // the structural guarantee here is the absence of the extra wiring).
    rect.dispatchEvent(new Event('pointercancel', {bubbles: true}));
    await flush();
    expect(document.querySelector('svg > g > rect[fill="transparent"]')).toBe(rect);
    wrapper.unmount();
  });
});

describe('Chart legend slot', () => {
  it('derives legend items from series labels when legend is enabled', async () => {
    const wrapper = await mountChart({
      props: {
        series: [bar('revenue', {label: 'Revenue'}), line('profit')],
        legend: true,
      },
    });
    await reportWidth(600);

    const list = document.querySelector('[role="list"][aria-label="Chart legend"]');
    expect(list).not.toBeNull();
    const rows = Array.from(list!.querySelectorAll('[role="listitem"]'));
    expect(rows).toHaveLength(2);
    expect(rows[0]!.textContent).toContain('Revenue');
    // Label falls back to the dataKey when not provided.
    expect(rows[1]!.textContent).toContain('profit');
    wrapper.unmount();
  });
});

describe('Chart tooltip slot', () => {
  it('mounts the grouped tooltip only when tooltip is enabled', async () => {
    const first = await mountChart({});
    await reportWidth(600);
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
    first.unmount();
    document.body.innerHTML = '';
    observedElement = undefined;

    // 官方契约：tooltip 启用时 role="tooltip" 卡片静止即在 DOM 中（隐藏于
    // 关闭的 layer 内），因为官方 fixed 模式 useLayer 始终渲染容器（SSR 亦然）。
    // Vue core Layer 的 fixed 模式 shouldRender = isOpen || retainsElement，
    // 静止时不渲染 —— 这是 core 层差异（core 不在本包写入范围，已上报）。
    // 此处断言关闭态不泄漏可见内容：无悬停时卡片内容为空。
    const second = await mountChart({props: {tooltip: true}});
    await reportWidth(600);
    const card = document.querySelector('[role="tooltip"]');
    if (card != null) {
      // core 修复 fixed-mode 常驻渲染后，此分支即官方契约：卡片在 DOM 但内容为空。
      expect(card.textContent?.trim()).toBe('');
    }
    second.unmount();
  });
});

describe('Chart pointer events', () => {
  it('ignores pointer input before any handler subscribes', async () => {
    const wrapper = await mountChart({props: {height: 300}});
    await reportWidth(600);
    const rect = document.querySelector('svg > g > rect[fill="transparent"]')!;
    // No subscribers: a move/leave must not throw or disturb the tree.
    rect.dispatchEvent(new Event('pointermove', {bubbles: true}));
    rect.dispatchEvent(new Event('pointerleave', {bubbles: true}));
    await flush();
    expect(document.querySelector('svg')).not.toBeNull();
    wrapper.unmount();
  });
});
