/** 移植上游 tokens/MotionTokenTable.tsx（DurationBar / EasingCurve / 两张表 + MotionTokenTable）。 */
import {defineComponent, h, onBeforeUnmount, onMounted, ref} from 'vue';
import {VStack, HStack} from '@syntrofic/core/Layout';
import {Text, Heading} from '@syntrofic/core/Text';
import {Table, pixel} from '@syntrofic/core/Table';
import {getTokensByPrefix} from './helpers';
import type {TokenTableProps} from './types';

const DurationBar = defineComponent(
  (props: {value: string}) => {
    const animate = ref(false);
    let interval: ReturnType<typeof setInterval> | undefined;
    onMounted(() => {
      interval = setInterval(() => {
        animate.value = !animate.value;
      }, 2000);
    });
    onBeforeUnmount(() => clearInterval(interval));
    return () =>
      h('div', {class: 'docs-duration-track'}, [
        h('div', {
          class: 'docs-duration-fill',
          style: {
            width: animate.value ? '100%' : '0%',
            transition: `width ${props.value} ease`,
          },
        }),
      ]);
  },
  {props: ['value']},
);

function evaluateBezier(x1: number, y1: number, x2: number, y2: number, t: number): number {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sampleX = (s: number) => ((ax * s + bx) * s + cx) * s;
  const sampleY = (s: number) => ((ay * s + by) * s + cy) * s;
  const sampleXDeriv = (s: number) => (3 * ax * s + 2 * bx) * s + cx;
  let g = t;
  for (let i = 0; i < 8; i++) {
    const cur = sampleX(g) - t;
    if (Math.abs(cur) < 1e-6) break;
    const d = sampleXDeriv(g);
    if (Math.abs(d) < 1e-6) break;
    g -= cur / d;
  }
  return sampleY(Math.max(0, Math.min(1, g)));
}

const EasingCurve = defineComponent(
  (props: {value: string}) => {
    const progress = ref(0);
    const match = /cubic-bezier\(\s*([\d.]+)\s*,\s*([-\d.]+)\s*,\s*([\d.]+)\s*,\s*([-\d.]+)\s*\)/.exec(
      props.value,
    );
    let raf: number | null = null;
    let running = false;
    onMounted(() => {
      if (!match) return;
      running = true;
      const duration = 1200, pause = 800, cycle = duration + pause;
      let start = 0;
      const tick = (ts: number) => {
        if (!running) return;
        if (!start) start = ts;
        const inCycle = (ts - start) % cycle;
        progress.value = inCycle < duration ? inCycle / duration : 1;
        if ((ts - start) % (cycle * 2) >= cycle * 2 - 16) start = ts;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    onBeforeUnmount(() => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
    });
    return () => {
      if (!match) return null;
      const [, x1, y1, x2, y2] = match.map(Number);
      const easedY = evaluateBezier(x1, y1, x2, y2, progress.value);
      const pad = 0.12;
      return h(HStack, {gap: 2, vAlign: 'center'}, () => [
        h(
          'svg',
          {
            width: 32,
            height: 24,
            viewBox: `${-pad} ${-pad} ${1 + pad * 2} ${1 + pad * 2}`,
            style: {flexShrink: '0'},
          },
          [
            h('path', {
              d: `M 0 1 C ${x1} ${1 - y1}, ${x2} ${1 - y2}, 1 0`,
              fill: 'none',
              stroke: 'var(--color-neutral)',
              'stroke-width': 0.04,
            }),
            h('path', {
              d: `M 0 1 C ${x1} ${1 - y1}, ${x2} ${1 - y2}, 1 0`,
              fill: 'none',
              stroke: 'var(--color-accent)',
              'stroke-width': 0.06,
              'stroke-dasharray': '1',
              'stroke-dashoffset': String(1 - progress.value),
              pathLength: '1',
            }),
            h('circle', {
              cx: String(progress.value),
              cy: String(1 - easedY),
              r: '0.06',
              fill: 'var(--color-accent)',
            }),
          ],
        ),
        h('div', {class: 'docs-easing-track'}, [
          h('div', {class: 'docs-easing-dot', style: {left: `${easedY * 100}%`}}),
        ]),
      ]);
    };
  },
  {props: ['value']},
);

function makePreviewTable(prefix: string, Preview: unknown) {
  return defineComponent(
    (props: TokenTableProps) => () => {
      const data = getTokensByPrefix(props.theme.tokens, prefix).map(name => ({
        tokenName: name,
        value: props.theme.token(name) || '',
      }));
      return h(Table, {
        data: data as Record<string, unknown>[],
        columns: [
          {key: 'tokenName', header: 'Token', width: pixel(200)},
          {
            key: 'value',
            header: 'Value',
            renderCell: (item: Record<string, unknown>) =>
              h(HStack, {gap: 2, vAlign: 'center'}, () => [
                h(Preview as never, {value: item.value as string}),
                h(Text, {type: 'code', color: 'secondary'}, () => item.value as string),
              ]),
          },
        ],
        density: 'spacious',
        dividers: 'rows',
      });
    },
    {props: ['theme']},
  );
}

export const DurationTokenTable = makePreviewTable('--duration-', DurationBar);
export const EasingTokenTable = makePreviewTable('--ease-', EasingCurve);

export const MotionTokenTable = defineComponent(
  (props: TokenTableProps) => () =>
    h(VStack, {gap: 6}, () => [
      h(VStack, {gap: 3}, () => [
        h(Heading, {level: 3}, () => 'Duration'),
        h(DurationTokenTable, {theme: props.theme}),
      ]),
      h(VStack, {gap: 3}, () => [
        h(Heading, {level: 3}, () => 'Easing'),
        h(EasingTokenTable, {theme: props.theme}),
      ]),
    ]),
  {props: ['theme'], name: 'MotionTokenTable'},
);
