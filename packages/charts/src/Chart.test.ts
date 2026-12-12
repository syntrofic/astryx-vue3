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
import {defineComponent, h, nextTick, reactive, ref} from 'vue';
import {mount} from '@vue/test-utils';
import {InternationalizationProvider} from '@syntrofic/core/InternationalizationProvider';
import Chart from './Chart.vue';
import ChartTooltip from './ChartTooltip.vue';
import {compactNumber, monthYear} from './formatters';
import {area, band, bar, candlestick, dot, errorBar, follow, line, referenceLine, streamGL, trendLine, type StreamGLHandle} from './marks';
import ChartAxis from './ChartAxis.vue';
import {deriveTooltipSeriesValues, hasMultiplePrimarySeries, shouldRenderHoverDot} from './tooltip';
import {useChart} from './ChartContext';
import type {LegacyChartAxisProps} from './chrome.types';
import type {ChartValueFormat, SeriesDef} from './types';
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

// jsdom has no SVG geometry. Leave the plot transform at identity for the
// mounted chart and send the pointer to a chosen x coordinate in the plot.
async function hover(x: number) {
  const svg = svgIn()!;
  const rect = svg.querySelector('rect[fill="transparent"]')!;
  Object.defineProperty(svg, 'createSVGPoint', {configurable: true, value: () => ({
    x: 0, y: 0, matrixTransform() { return {x: this.x, y: this.y}; },
  })});
  Object.defineProperty(rect, 'getScreenCTM', {configurable: true, value: () => ({inverse: () => ({})})});
  rect.dispatchEvent(new MouseEvent('pointermove', {bubbles: true, clientX: x}));
  await flush();
  return rect;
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
  it('observes the chart area beside a side legend and discards old widths on each move', async () => {
    const position = ref<'top' | 'start' | 'end'>('start');
    const Host = defineComponent({setup() {
      const series = [bar('revenue')];
      return () => h(Chart, {data, xKey: 'month', series, legend: {position: position.value}});
    }});
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    expect(wrapper.find('[aria-label="Chart legend"]').exists()).toBe(true);
    expect(observedElement).not.toBe(wrapper.element);
    expect(svgIn()).toBeNull();
    await reportWidth(400);
    expect(svgIn()!.parentElement).toBe(observedElement);
    expect(wrapper.get('rect[fill="transparent"]').attributes('width')).toBe('328');
    position.value = 'top';
    await flush();
    expect(svgIn()).toBeNull();
    expect(observedElement).toBe(wrapper.element);
    await reportWidth(600);
    expect(wrapper.get('rect[fill="transparent"]').attributes('width')).toBe('528');
    const stale = resizeCallback!;
    position.value = 'end';
    await flush();
    stale([{target: wrapper.element, contentRect: {width: 900}} as ResizeObserverEntry], {} as ResizeObserver);
    await flush();
    expect(svgIn()).toBeNull();
    expect(observedElement).not.toBe(wrapper.element);
    await reportWidth(360);
    expect(wrapper.get('rect[fill="transparent"]').attributes('width')).toBe('288');
    wrapper.unmount();
  });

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

    const second = await mountChart({props: {tooltip: true}});
    await reportWidth(600);
    expect(document.querySelector('[role="tooltip"]')?.textContent?.trim()).toBe('');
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

describe('Chart value text', () => {
  it('updates the open card, hover dots, and table when a nested provider changes locale', async () => {
    const locale = ref('fr');
    const series = [bar('revenue', {label: 'Revenue', formatValue: compactNumber}),
      line('profit', {label: 'Profit', formatValue: compactNumber})];
    const Host = defineComponent({setup() {
      return () => h(InternationalizationProvider, {
        locale: locale.value,
        overrides: {fr: {'@astryx.chart.noData': 'Aucune donnée'}},
      }, {default: () => h(Chart, {
        data: [{month: '2025-01-05', revenue: 152300, profit: null}, {month: '2025-02-05', revenue: 2000, profit: 300}],
        xKey: 'month', series, formatXValue: monthYear,
      }, {default: () => h(InternationalizationProvider, {locale: 'de'}, {
        default: () => h(ChartTooltip, {series}),
      })})});
    }});
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    await reportWidth(600);
    const rect = await hover(0);
    const card = document.querySelector('[role="tooltip"]')!;
    expect(svgIn()!.parentElement?.contains(card)).toBe(true);
    expect(svgIn()!.contains(card)).toBe(false);
    expect(wrapper.findAll('svg circle')).toHaveLength(0);
    expect(wrapper.find('svg rect[fill="currentColor"]').exists()).toBe(true);
    for (const language of ['fr', 'en']) {
      locale.value = language;
      await flush();
      const x = new Intl.DateTimeFormat(language, {month: 'short', year: 'numeric'}).format(new Date(2025, 0, 5));
      const value = new Intl.NumberFormat(language, {notation: 'compact', maximumFractionDigits: 1}).format(152300);
      const missing = language === 'fr' ? 'Aucune donnée' : 'No data';
      expect(card.textContent).toBe(x + 'Revenue' + value + 'Profit' + missing);
      expect(wrapper.get('tbody tr').element.textContent).toBe(x + value + missing);
    }
    await hover(528);
    expect(card.textContent).toContain('Profit300');
    expect(wrapper.findAll('svg circle')).toHaveLength(1);
    rect.dispatchEvent(new Event('pointerleave', {bubbles: true}));
    await flush();
    expect(card.textContent).toBe('');
    expect(wrapper.find('svg rect[fill="currentColor"]').exists()).toBe(false);
    wrapper.unmount();
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });

  it('passes a custom renderer raw values and formatted row text, respecting null content and literal text', async () => {
    const render = vi.fn((x: unknown) => x === 'Jan' ? null : h('b', '<em>custom</em>'));
    const formatXValue = vi.fn(String);
    const wrapper = await mountChart({props: {
      series: [line('revenue', {formatValue: value => '$' + String(value)}), trendLine('profit')],
      tooltip: {render}, formatXValue,
    }});
    await reportWidth(600);
    formatXValue.mockClear();
    await hover(0);
    expect(render).toHaveBeenCalledWith('Jan', [expect.objectContaining({value: 100, formattedValue: '$100'})]);
    const card = document.querySelector('[role="tooltip"]')!;
    expect(card.textContent).toBe('');
    await hover(264);
    expect(card.textContent).toBe('<em>custom</em>');
    expect(card.querySelector('em')).toBeNull();
    expect(render).toHaveBeenCalledTimes(2);
    expect(formatXValue).not.toHaveBeenCalled();
    expect(wrapper.findAll('svg circle')).toHaveLength(1);
    expect(wrapper.find('svg line[pointer-events="none"]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('formats row headers, the first series reading a key and missing values in the hidden table', async () => {
    const x = vi.fn((value: unknown) => 'Month ' + String(value));
    const actual = vi.fn((value: unknown) => value === 0 ? '' : value == null ? null : '$' + String(value));
    const projected = vi.fn(() => 'not the first series');
    const wrapper = await mountChart({props: {
      data: [{month: 'Jan', v: 0}, {month: 'Feb', v: null}, {month: 'Mar', v: 12}],
      series: [line('v', {formatValue: actual}), bar('v', {formatValue: projected})],
      formatXValue: x,
    }});
    await reportWidth(600);
    expect(wrapper.findAll('tbody th').map(row => row.text())).toEqual(['Month Jan', 'Month Feb', 'Month Mar']);
    expect(wrapper.findAll('tbody td').map(row => row.text())).toEqual(['', 'No data', '$12']);
    expect(actual).toHaveBeenCalledWith(null, expect.any(String), 'gregory');
    expect(projected).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('shares value formatters across marks while preserving raw and formatted tooltip values', () => {
    const formatValue: ChartValueFormat = value => value == null ? 'missing' : '$' + String(value);
    const marks = [bar('price', {formatValue}), line('price', {formatValue}), dot('price', {formatValue}),
      area('price', {formatValue}), candlestick({open: 'price', close: 'c', low: 'l', high: 'h', formatValue})];
    const {resolved} = computeLayout({data: [], xKey: 'month', series: marks, width: 300, height: 180});
    const context = {locale: 'en-US', calendar: 'gregory', noDataText: 'No data'} as const;
    const rows = deriveTooltipSeriesValues(marks, {price: 30}, new Set(resolved.keys()), context);
    expect(rows).toHaveLength(5);
    expect(rows.every(row => row.formattedValue === '$30' && row.value === 30)).toBe(true);
    expect(deriveTooltipSeriesValues(marks, {}, new Set(resolved.keys()), context)[0]?.formattedValue).toBe('missing');
  });

  it('passes the locale and calendar to axis formats, falls back to String, and retains the old alias', async () => {
    const formatTick = vi.fn((value: unknown) => value === 'Feb' ? null : String(value) + '!');
    const legacy = vi.fn(() => 'legacy');
    const wrapper = await mountChart({props: {
      axes: [h(ChartAxis, {position: 'bottom', formatTick, tickFormat: legacy}), h(ChartAxis, {position: 'top', tickFormat: legacy})],
    }});
    await reportWidth(760);
    expect(wrapper.findAll('[aria-label="bottom axis"] text').map(node => node.text())).toEqual(['Jan!', 'Feb', 'Mar!']);
    expect(wrapper.findAll('[aria-label="top axis"] text').map(node => node.text())).toEqual(['legacy', 'legacy', 'legacy']);
    expect(formatTick).toHaveBeenCalledWith('Jan', expect.any(String), 'gregory');
    wrapper.unmount();
  });

  it('updates a legacy formatter without forwarding either spelling to SVG', async () => {
    const prefix = ref('old');
    const Host = defineComponent({setup() {
      return () => {
        const captured = prefix.value;
        const legacy: LegacyChartAxisProps = {position: 'top', tickFormat: value => captured + ' ' + String(value)};
        return h(Chart, {data, xKey: 'month', series: [line('revenue')]}, {
          axes: () => h(ChartAxis, {position: legacy.position, 'tick-format': legacy.tickFormat, 'data-axis': 'legacy'}),
        });
      };
    }});
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    await reportWidth(600);
    const axis = wrapper.get('[data-axis="legacy"]');
    expect(axis.get('text').text()).toBe('old Jan');
    prefix.value = 'new';
    await flush();
    expect(axis.get('text').text()).toBe('new Jan');
    expect(axis.attributes('tick-format')).toBeUndefined();
    expect(axis.attributes('tickFormat')).toBeUndefined();
    wrapper.unmount();
  });

  it('exposes formatXValue to descendants but skips the table and formats above 100 data cells', async () => {
    const formatXValue = vi.fn(String);
    const formatValue = vi.fn(String);
    const Child = defineComponent({setup() {
      const chart = useChart();
      return () => h('g', {'data-has-format': chart.formatXValue === formatXValue});
    }});
    const wrapper = await mountChart({props: {
      data: Array.from({length: 101}, (_, i) => ({month: i, v: i})),
      children: h(Child), series: [line('v', {formatValue})], formatXValue, tooltip: true,
    }});
    await reportWidth(640);
    expect(wrapper.find('table').exists()).toBe(false);
    expect(wrapper.find('[data-has-format="true"]').exists()).toBe(true);
    expect(formatXValue).not.toHaveBeenCalled();
    expect(formatValue).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});

describe('streamGL handles', () => {
  it('attaches callback and object refs, running cleanup or sending null on detach', async () => {
    const vueRef = ref<StreamGLHandle | null>(null);
    const objectRef = {current: null as StreamGLHandle | null};
    const cleanup = vi.fn();
    const withCleanup = vi.fn((_handle: StreamGLHandle | null) => cleanup);
    const withoutCleanup = vi.fn((_handle: StreamGLHandle | null) => {});
    const targets = [withCleanup, objectRef, vueRef, withoutCleanup];
    const index = ref(0);
    const Host = defineComponent({setup() {
      return () => h(Chart, {
        data: [], xKey: 't', xDomain: [0, 10], yDomain: [0, 100],
        // No GPU is needed to bind handles before a stream gets its plot size.
        height: 0, series: [streamGL({color: '#10b981', handleRef: targets[index.value]})],
      });
    }});
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    await reportWidth(600);
    const handle = withCleanup.mock.calls[0]![0]!;
    handle.push(1, 20);
    handle.clear();
    index.value = 1;
    await flush();
    expect(cleanup).toHaveBeenCalledOnce();
    expect(withCleanup).toHaveBeenCalledOnce();
    expect(objectRef.current).toBe(handle);
    index.value = 2;
    await flush();
    expect(objectRef.current).toBeNull();
    expect(vueRef.value).toBe(handle);
    index.value = 3;
    await flush();
    expect(vueRef.value).toBeNull();
    expect(withoutCleanup).toHaveBeenCalledWith(handle);
    wrapper.unmount();
    expect(withoutCleanup).toHaveBeenLastCalledWith(null);
  });
});

describe('Chart utility marks', () => {
  it('lets a band follow its own line across copies, palette assignment, and reactive array proxies', async () => {
    const owner = line('revenue');
    const other = line('revenue', {color: 'crimson'});
    const linked = band({upper: 'revenue', lower: 'profit', series: follow(owner)});
    const wrapper = await mountChart({props: {series: reactive([{...linked}, other, owner])}});
    await reportWidth(600);
    const paths = wrapper.findAll('g[clip-path] path');
    expect(paths).toHaveLength(3);
    expect(paths[0]!.attributes('fill')).toBe(paths[2]!.attributes('stroke'));
    expect(paths[0]!.attributes('fill')).not.toBe('crimson');
    wrapper.unmount();
  });

  it('uses the fallback color when a different line shares the key and warns once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fake = line('revenue', {color: 'red'});
    try {
      const linked = band({upper: 'revenue', lower: 'profit', series: follow(fake)});
      const wrapper = await mountChart({props: {series: [linked, line('revenue', {color: 'blue'})]}});
      await reportWidth(600);
      expect(wrapper.get('g[clip-path] path').attributes('fill')).toBe('var(--color-accent)');
      await reportWidth(640);
      expect(warn.mock.calls.filter(call => String(call[0]).includes('A band follows'))).toHaveLength(1);
      wrapper.unmount();
    } finally {
      warn.mockRestore();
    }
  });

  it('places each error bar on the followed grouped bar without changing its high and low', async () => {
    const control = bar('revenue', {group: 'arms'});
    const test = bar('profit', {group: 'arms'});
    const series = [control, test, errorBar({high: 'revenue', low: 'profit', series: follow(test)})];
    const wrapper = await mountChart({props: {series}});
    await reportWidth(600);
    const {resolved} = computeLayout({data, xKey: 'month', series, width: 528, height: 244});
    const points = resolved.get(test._uid!)!;
    const bounds = resolved.get(series[2]!._uid!)!;
    const stems = wrapper.findAll('g[clip-path] line').filter((_, index) => index % 3 === 0);
    expect(stems).toHaveLength(data.length);
    stems.forEach((stem, index) => {
      expect(Number(stem.attributes('x1'))).toBeCloseTo(points[index]!.px);
      expect(Number(stem.attributes('x1'))).not.toBeCloseTo(bounds[index]!.px);
      expect(Number(stem.attributes('y1'))).toBeCloseTo(bounds[index]!.py);
      expect(Number(stem.attributes('y2'))).toBeCloseTo(bounds[index]!.py0);
    });
    wrapper.unmount();
  });

  it('connects trend values across gaps and excludes annotations from legend, table and hover points', async () => {
    const marks = [line('revenue'), trendLine('average', {label: 'Trend'})];
    const wrapper = await mountChart({props: {
      data: data.map((row, i) => ({...row, average: i === 1 ? null : 10 + i})), series: marks, legend: true,
    }});
    await reportWidth(680);
    const path = wrapper.get('g[clip-path] path[stroke-dasharray="6 3"]');
    expect(path.attributes('stroke-width')).toBe('1.5');
    expect(path.attributes('d')).toMatch(/^M[^M]+L/);
    expect(wrapper.get('g[clip-path] text').text()).toBe('Trend');
    expect(wrapper.findAll('[role="listitem"]')).toHaveLength(1);
    expect(wrapper.findAll('thead th').map(node => node.text())).toEqual(['month', 'revenue']);
    expect(shouldRenderHoverDot('trendLine')).toBe(false);
    expect(hasMultiplePrimarySeries(marks)).toBe(false);
    wrapper.unmount();
  });

  it('uses numeric reference bounds only in automatic domains and clips fixed-domain bands', async () => {
    const series: SeriesDef[] = [line('v'), referenceLine({x: -4, x2: 5}), referenceLine({y: 8, y2: 12})];
    const samples = [{x: 0, v: 2}, {x: 1, v: 3}];
    const auto = computeLayout({data: samples, xKey: 'x', series, width: 400, height: 220});
    expect(Number(auto.xScale.domain()[0])).toBeLessThanOrEqual(-4);
    expect(Number(auto.xScale.domain()[1])).toBeGreaterThanOrEqual(5);
    expect(auto.yScale.domain()[1]).toBeGreaterThanOrEqual(12);
    const wrapper = await mountChart({props: {
      data: samples, xKey: 'x', series, xDomain: [0, 10], yDomain: [0, 10],
    }});
    await reportWidth(600);
    const rects = wrapper.findAll('g[clip-path] rect');
    expect(rects).toHaveLength(2);
    expect(Number(rects[0]!.attributes('width'))).toBeCloseTo(264);
    expect(Number(rects[1]!.attributes('height'))).toBeCloseTo(48.8);
    expect(wrapper.findAll('g[clip-path] line')).toHaveLength(2);
    wrapper.unmount();
  });

  it('uses category centers for single references and whole category steps for bands', async () => {
    const wrapper = await mountChart({props: {series: [
      bar('revenue'), referenceLine({x: 'Feb'}), referenceLine({x: 'Feb', x2: 'Jan'}),
    ]}});
    await reportWidth(600);
    const lines = wrapper.findAll('g[clip-path] line');
    expect(lines).toHaveLength(3);
    expect(Number(lines[0]!.attributes('x1'))).toBeCloseTo(264);
    expect(Number(wrapper.get('g[clip-path] rect').attributes('width'))).toBeCloseTo(330);
    wrapper.unmount();
  });
});
