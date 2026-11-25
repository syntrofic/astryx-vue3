// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref} from 'vue';
import {Button, Stack} from '@syntrofic/core';
import {Theme, defineTheme} from '@syntrofic/core/theme';
import ThemedChart from './ChartThemingBarsStory.vue';
import {hoverFill, quarterlySeries} from './rechartsStoryData';
import {storyButton, waitForStoryElement} from './storyInteractions';
import {story} from './tableSatelliteStoryHelpers';

const customSeries = defineTheme({
  name: 'chart-theming-custom-series',
  tokens: {
    '--color-data-categorical-blue': ['#005A4E', '#72E1C1'],
    '--color-data-categorical-orange': ['#7A2E00', '#FFB280'],
  },
});

const [revenueSeries, costSeries] = quarterlySeries;
const barSelector = (fill: string) => `.recharts-bar-rectangle path[fill="${fill}"]`;
const surfaceSelector = 'svg.recharts-surface';

function chartBars(canvas: ParentNode) {
  const revenue = canvas.querySelector<SVGPathElement>(barSelector(revenueSeries.color));
  const costs = canvas.querySelector<SVGPathElement>(barSelector(costSeries.color));
  return revenue && costs ? {revenue, costs} : null;
}

function svgFill(element: SVGElement) {
  return element.ownerDocument.defaultView?.getComputedStyle(element).fill;
}

function paintedChartBars(canvas: ParentNode) {
  const bars = chartBars(canvas);
  if (!bars) return;
  const revenueFill = svgFill(bars.revenue);
  const costsFill = svgFill(bars.costs);
  return revenueFill && costsFill ? {...bars, revenueFill, costsFill} : undefined;
}

function resolveSvgFill(reference: SVGPathElement, fill: string) {
  const svg = reference.ownerSVGElement;
  if (!svg) throw new Error('Expected the chart bar to belong to an SVG surface');
  const probe = svg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'rect');
  probe.setAttribute('fill', fill);
  probe.setAttribute('width', '1');
  probe.setAttribute('height', '1');
  probe.setAttribute('x', '-2');
  probe.setAttribute('y', '-2');
  probe.style.visibility = 'hidden';
  svg.append(probe);
  const resolved = svgFill(probe);
  probe.remove();
  return resolved;
}

function visible(element: Element | null) {
  if (!element?.getClientRects().length) return false;
  return element.ownerDocument.defaultView?.getComputedStyle(element).visibility === 'visible';
}

function clickButton(canvas: HTMLElement, label: string) {
  const button = storyButton(canvas, label) ?? [...canvas.querySelectorAll('button')].find(
    element => element.textContent?.trim() === label,
  );
  if (!button) throw new Error(`Could not find the ${label} button`);
  button.click();
}

async function waitForColor(canvas: HTMLElement, signal: AbortSignal, revenue: string, costs: string) {
  await waitForStoryElement(canvas, signal, () => {
    const bars = paintedChartBars(canvas);
    return bars?.revenueFill === revenue && bars.costsFill === costs ? bars : undefined;
  });
}

export default [
  story('ThemeTokens', () => {
    const highlight = ref(false);
    return () => h(Stack, {direction: 'vertical', gap: 3}, {default: () => [
      h(Button, {label: highlight.value ? 'Clear Revenue highlight' : 'Highlight Revenue',
        onClick: () => { highlight.value = !highlight.value; }}),
      h(ThemedChart, {highlightRevenue: highlight.value}),
    ]});
  }, {
    play: async (canvas, signal) => {
      const bars = await waitForStoryElement(canvas, signal, () => paintedChartBars(canvas));
      const group = canvas.querySelector('[role="group"][aria-label="Quarterly performance chart"]');
      if (!visible(group)) throw new Error('The labeled chart group was missing');
      const hoverRevenue = hoverFill(revenueSeries.color);
      const activeFill = resolveSvgFill(bars.revenue, hoverRevenue);
      const view = bars.revenue.ownerDocument.defaultView;
      if (!view || bars.revenue.hasAttribute('stroke') || bars.costs.hasAttribute('stroke')) throw new Error('Unexpected bar outline');
      if (!activeFill || activeFill === bars.revenueFill) throw new Error('The hover token did not change the fill');
      const bounds = bars.revenue.getBoundingClientRect();
      bars.revenue.dispatchEvent(new view.MouseEvent('mousemove', {
        bubbles: true, clientX: bounds.left + bounds.width / 2, clientY: bounds.top + bounds.height / 2,
      }));
      await waitForStoryElement(canvas, signal, () => {
        const cursor = canvas.querySelector('.recharts-tooltip-cursor');
        const active = canvas.querySelector('.recharts-active-bar path');
        const tooltip = canvas.querySelector('[data-chart-tooltip]');
        return cursor?.getAttribute('fill') === 'var(--color-tint-hover)' && cursor.getAttribute('fill-opacity') === '0.05'
          && active?.getAttribute('fill') === hoverRevenue && !active.hasAttribute('stroke') && visible(tooltip)
          && visible(tooltip?.querySelector('[data-series-cue="costs"]') ?? null) ? active : null;
      });
      clickButton(canvas, 'Highlight Revenue');
      await waitForStoryElement(canvas, signal, () => {
        const marked = canvas.querySelector<SVGPathElement>(barSelector(hoverRevenue));
        return marked && svgFill(marked) === activeFill && !marked.hasAttribute('stroke') ? marked : null;
      });
      const radius = Number(canvas.querySelector('[data-bar-radius]')?.getAttribute('data-bar-radius'));
      const legend = canvas.querySelector('ul[aria-label="Chart series"]');
      const caption = canvas.querySelector('table caption');
      if (!Number.isFinite(radius) || radius <= 5 || !bars.revenue.getAttribute('d')?.includes(`A ${radius},${radius}`)
        || canvas.querySelector('.recharts-cartesian-grid line')?.getAttribute('stroke') !== 'var(--color-border)'
        || canvas.querySelector('.recharts-cartesian-axis-tick-value')?.getAttribute('fill') !== 'var(--color-text-secondary)'
        || !visible(legend) || legend?.querySelector('li:last-child line')?.hasAttribute('stroke-dasharray')
        || !visible(caption) || caption?.textContent?.trim() !== 'Quarterly performance values') {
        throw new Error('Theme tokens or accessible chart context were missing');
      }
    },
  }),
  story('SquareBars', () => () => h(ThemedChart, {useThemeRadius: false}), {
    play: async (canvas, signal) => {
      const {revenue} = await waitForStoryElement(canvas, signal, () => paintedChartBars(canvas));
      const heading = canvas.querySelector('h3');
      const path = revenue.getAttribute('d');
      if (canvas.querySelector('[data-bar-radius]')?.getAttribute('data-bar-radius') !== '0' ||
        !path || path.includes('A ') || !visible(heading) ||
        heading?.textContent?.trim() !== 'Quarterly performance — square bars') {
        throw new Error('Square bars did not opt out of the radius token');
      }
    },
  }),
  story('CustomDataTokens', () => () => h(Theme, {theme: customSeries, mode: 'light'}, {default: () => h(ThemedChart)}), {
    play: (canvas, signal) => waitForColor(canvas, signal, 'rgb(0, 90, 78)', 'rgb(122, 46, 0)'),
  }),
  story('RuntimeThemeSwitch', () => {
    const mode = ref<'light' | 'dark'>('light');
    return () => h(Theme, {theme: customSeries, mode: mode.value}, {default: () => h(Stack, {direction: 'vertical', gap: 3}, {
      default: () => [
        h(Button, {label: mode.value === 'light' ? 'Switch to dark mode' : 'Switch to light mode',
          onClick: () => { mode.value = mode.value === 'light' ? 'dark' : 'light'; }}),
        h(ThemedChart),
      ],
    })});
  }, {
    play: async (canvas, signal) => {
      await waitForColor(canvas, signal, 'rgb(0, 90, 78)', 'rgb(122, 46, 0)');
      const surface = canvas.querySelector<SVGSVGElement>(surfaceSelector);
      if (!surface) throw new Error('The chart surface was missing');
      surface.focus();
      if (surface.ownerDocument.activeElement !== surface) throw new Error('The chart surface could not be focused');
      clickButton(canvas, 'Switch to dark mode');
      await waitForColor(canvas, signal, 'rgb(114, 225, 193)', 'rgb(255, 178, 128)');
      if (canvas.querySelector(surfaceSelector) !== surface || surface.ownerDocument.activeElement !== surface) {
        throw new Error('Mode change replaced or unfocused the chart');
      }
    },
  }),
];
