// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, onBeforeUnmount, onMounted, ref} from 'vue';
import {
  Chart,
  ChartGrid,
  bar,
  line,
  type ChartTooltipProps,
  type TooltipSeriesValue,
} from '@syntrofic/charts';
import {Text, VStack} from '@syntrofic/core';
import {defineTheme, MediaTheme, Theme} from '@syntrofic/core/theme';
import {monthlyData} from './chartsStoryData';
import {axes, chartFixture, CurrencyAxes} from './chartsMarkStorySupport';
import type {Fixture} from './storyCatalog';

function tooltipChart(showLineDots = false) {
  return h(Chart, {
    data: monthlyData,
    xKey: 'month',
    series: [
      bar('revenue', {color: '#3b82f6', label: 'Revenue', stack: 'x'}),
      bar('costs', {color: '#ef4444', label: 'Costs', stack: 'x'}),
      line('trend', {color: '#f59e0b', label: 'Trend', dots: showLineDots}),
    ],
    tooltip: true,
    grid: h(ChartGrid),
    axes: h(CurrencyAxes),
    height: 320,
  });
}

const supportTickets = [
  {day: 'Mon', opened: 142, resolved: 128},
  {day: 'Tue', opened: 156, resolved: 149},
  {day: 'Wed', opened: 131, resolved: 140},
  {day: 'Thu', opened: 148, resolved: 151},
  {day: 'Fri', opened: 119, resolved: 133},
  {day: 'Sat', opened: 54, resolved: 61},
  {day: 'Sun', opened: 47, resolved: 50},
];

function supportTicketsChart(tooltip: Omit<ChartTooltipProps, 'series'>) {
  return h(Chart, {
    data: supportTickets,
    xKey: 'day',
    series: [
      bar('opened', {label: 'Opened'}),
      line('resolved', {label: 'Resolved'}),
    ],
    title: 'Support tickets per day',
    subtitle: 'Tickets opened and resolved, one week',
    legend: true,
    tooltip,
    grid: h(ChartGrid),
    axes: axes(),
    height: 320,
  });
}

function renderBacklog(day: unknown, rows: TooltipSeriesValue[]) {
  const valueOf = (key: string) =>
    Number(rows.find((row) => row.key === key)?.value);
  const opened = valueOf('opened');
  const resolved = valueOf('resolved');
  const change = opened - resolved;
  return h(
    VStack,
    {gap: 1},
    {
      default: () => [
        h(
          Text,
          {type: 'body', weight: 'semibold'},
          {default: () => String(day)},
        ),
        h(Text, {type: 'supporting'}, {default: () => `Opened: ${opened}`}),
        h(Text, {type: 'supporting'}, {default: () => `Resolved: ${resolved}`}),
        h(
          Text,
          {type: 'supporting', weight: 'semibold'},
          {
            default: () =>
              `Backlog change: ${change > 0 ? `+${change}` : change}`,
          },
        ),
      ],
    },
  );
}

const modalTheme = defineTheme({
  name: 'chart-tooltip-modal-test',
  tokens: {'--color-accent': '#7c3aed'},
});

const ModalFixture = defineComponent({
  setup() {
    const dialog = ref<HTMLDialogElement | null>(null);
    onMounted(() => dialog.value?.showModal());
    onBeforeUnmount(() => dialog.value?.close());
    return () =>
      h(
        Theme,
        {theme: modalTheme, mode: 'light'},
        {
          default: () =>
            h(
              MediaTheme,
              {mode: 'dark'},
              {
                default: () =>
                  h(
                    'dialog',
                    {
                      ref: dialog,
                      'aria-label': 'Chart tooltip layering test',
                      style: {
                        inlineSize: '720px',
                        maxInlineSize: 'calc(100vw - 32px)',
                        padding: 'var(--spacing-4)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-container)',
                        backgroundColor: 'var(--color-background-surface)',
                      },
                    },
                    [tooltipChart(true)],
                  ),
              },
            ),
        },
      );
  },
});

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function eventSurface(canvas: HTMLElement) {
  return canvas.querySelector<SVGRectElement>('svg rect[fill="transparent"]');
}

function tooltipHost(canvas: HTMLElement) {
  return eventSurface(canvas)?.ownerSVGElement?.parentElement
    ?.querySelector<HTMLElement>('.astryx-charts__tooltip:has([role="tooltip"])') ?? null;
}

async function waitFor(
  canvas: HTMLElement,
  signal: AbortSignal,
  ready: () => unknown,
  message: string,
) {
  const win = canvas.ownerDocument.defaultView;
  assert(win, 'Chart preview window is missing');
  const deadline = win.performance.now() + 3000;
  while (!signal.aborted && !ready()) {
    assert(win.performance.now() < deadline, message);
    await new Promise<void>((resolve) =>
      win.requestAnimationFrame(() => resolve()),
    );
  }
}

function move(surface: SVGRectElement, point: Element) {
  const win = surface.ownerDocument.defaultView;
  assert(win, 'Chart event window is missing');
  const rect = point.getBoundingClientRect();
  const plot = surface.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = plot.top + plot.height / 2;
  surface.dispatchEvent(
    new win.PointerEvent('pointermove', {
      bubbles: true,
      pointerType: 'mouse',
      clientX: x,
      clientY: y,
    }),
  );
  return {x, y};
}

function leaves(element: Element | null) {
  return Array.from(element?.querySelectorAll('*') ?? [])
    .filter(
      (child) => child.childElementCount === 0 && child.textContent?.trim(),
    )
    .map((child) => child.textContent?.trim());
}

async function playDefault(canvas: HTMLElement, signal: AbortSignal) {
  const expected = ['Apr', 'Revenue', '61', 'Costs', '38', 'Trend', '48'];
  const april = monthlyData.find((row) => row.month === 'Apr');
  assert(
    april?.revenue === 61 && april.costs === 38 && april.trend === 48,
    'April source data changed',
  );
  const getTick = () =>
    Array.from(
      canvas.querySelectorAll('g[aria-label="bottom axis"] text'),
    ).find((tick) => tick.textContent === 'Apr');
  await waitFor(
    canvas,
    signal,
    () => {
      const width = eventSurface(canvas)?.getBoundingClientRect().width ?? 0;
      return width > 0 && getTick();
    },
    'Chart surface or April tick is missing',
  );
  if (signal.aborted) return;
  const surface = eventSurface(canvas);
  const tick = getTick();
  const win = canvas.ownerDocument.defaultView;
  assert(surface && tick && win, 'Chart replay targets are missing');
  const plot = surface.getBoundingClientRect();
  const tickRect = tick.getBoundingClientRect();
  const before = canvas.ownerDocument.elementFromPoint(
    tickRect.left + tickRect.width / 2,
    plot.top + plot.height / 2,
  );
  assert(before === surface, 'Chart pointer surface is obscured before hover');
  assert(
    !tooltipHost(canvas)?.matches(':popover-open'),
    'Tooltip opened before hover',
  );
  const {x, y} = move(surface, tick);
  await waitFor(
    canvas,
    signal,
    () =>
      tooltipHost(canvas)?.matches(':popover-open') &&
      JSON.stringify(leaves(tooltipHost(canvas))) === JSON.stringify(expected),
    'April tooltip did not show all three values',
  );
  if (signal.aborted) return;
  assert(
    canvas.ownerDocument.elementFromPoint(x, y) === surface,
    'Hover indicator took the pointer hit',
  );
  const rect = tooltipHost(canvas)?.getBoundingClientRect();
  assert(
    rect && rect.width > 0 && rect.height > 0,
    'Open tooltip has no geometry',
  );
  assert(
    rect.left >= 0 &&
      rect.top >= 0 &&
      rect.right <= win.innerWidth &&
      rect.bottom <= win.innerHeight,
    'Tooltip exceeds the viewport',
  );
  const leave = {relatedTarget: canvas.ownerDocument.body, pointerType: 'mouse'};
  // The same pointer transition emits pointerout and pointerleave; Vue listens
  // for pointerleave while the original story used React's delegated pointerout.
  surface.dispatchEvent(new win.PointerEvent('pointerout', {...leave, bubbles: true}));
  surface.dispatchEvent(new win.PointerEvent('pointerleave', leave));
  await waitFor(
    canvas,
    signal,
    () =>
      !tooltipHost(canvas)?.matches(':popover-open') &&
      leaves(tooltipHost(canvas)).length === 0,
    'Tooltip stayed visible after leaving the plot',
  );
}

async function playModal(canvas: HTMLElement, signal: AbortSignal) {
  const points = () =>
    canvas.querySelectorAll<SVGCircleElement>('svg g[clip-path] circle');
  const dialog = canvas.querySelector('dialog');
  const win = canvas.ownerDocument.defaultView;
  await waitFor(
    canvas,
    signal,
    () => {
      const width = eventSurface(canvas)?.getBoundingClientRect().width ?? 0;
      return dialog?.matches(':modal') && width > 0 && points().length >= 2;
    },
    'Modal, chart surface or chart points are missing',
  );
  if (signal.aborted) return;
  const surface = eventSurface(canvas);
  const [january, february] = points();
  assert(
    dialog && win && surface && january && february,
    'Modal replay targets are missing',
  );
  const lifecycle: {openingHost: HTMLElement | null; states: string[]} = {openingHost: null, states: []};
  const record = (event: Event) => {
    const host = tooltipHost(canvas);
    if (host && event.target === host) {
      lifecycle.openingHost ??= host;
      lifecycle.states.push((event as ToggleEvent).newState);
    }
  };
  dialog.addEventListener('beforetoggle', record, true);
  try {
    move(surface, january);
    await waitFor(
      canvas,
      signal,
      () =>
        tooltipHost(canvas)?.matches(':popover-open') &&
        tooltipHost(canvas)?.textContent?.includes('Jan'),
      'January tooltip did not open above the modal',
    );
    if (signal.aborted) return;
    const layer = tooltipHost(canvas);
    assert(
      layer && lifecycle.openingHost === layer && lifecycle.states.join() === 'open',
      'January did not create a single top-layer entry',
    );
    move(surface, february);
    await waitFor(
      canvas,
      signal,
      () =>
        tooltipHost(canvas) === layer &&
        layer.matches(':popover-open') &&
        layer.textContent?.includes('Feb'),
      'February did not update the active tooltip',
    );
    if (signal.aborted) return;
    await new Promise<void>((resolve) =>
      win.requestAnimationFrame(() => resolve()),
    );
    if (signal.aborted) return;
    assert(
      lifecycle.states.join() === 'open',
      'Moving between points reopened the tooltip',
    );
    assert(
      dialog.matches(':modal') && dialog.contains(layer),
      'Tooltip escaped the native modal',
    );
    assert(
      layer.closest('[data-astryx-theme="chart-tooltip-modal-test"]'),
      'Tooltip lost the theme scope',
    );
    assert(
      layer.closest('[data-astryx-media="dark"]'),
      'Tooltip lost the dark media scope',
    );
    assert(
      win.getComputedStyle(layer).zIndex === 'auto',
      'Tooltip uses z-index instead of the native top layer',
    );
    const rect = layer.getBoundingClientRect();
    assert(rect.width > 0 && rect.height > 0, 'Modal tooltip has no geometry');
  } finally {
    dialog.removeEventListener('beforetoggle', record, true);
  }
}

const stories: readonly Fixture[] = [
  {...chartFixture('Default', () => tooltipChart()), play: playDefault},
  chartFixture('CustomRender', () =>
    supportTicketsChart({render: renderBacklog}),
  ),
  chartFixture('HoverIndicatorOff', () =>
    supportTicketsChart({hoverIndicator: false}),
  ),
  chartFixture('HoverDotsOff', () =>
    supportTicketsChart({showHoverDots: false}),
  ),
  {name: 'ModalLayering', view: ModalFixture, play: playModal},
];

export default stories;
