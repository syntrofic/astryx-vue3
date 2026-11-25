// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, onMounted, ref, watch} from 'vue';
import {CodeEditor} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

function generateCode(lineCount: number): string {
  const lines: string[] = [];
  for (let i = 0; i < lineCount; i++) {
    switch (i % 6) {
      case 0:
        lines.push(`import {Component${i}} from './module${i}';`);
        break;
      case 1:
        lines.push(`const value${i} = ${i} + Math.random();`);
        break;
      case 2:
        lines.push(`function compute${i}(x: number): number {`);
        break;
      case 3:
        lines.push(`  return x * ${i} + value${Math.max(0, i - 2)};`);
        break;
      case 4:
        lines.push('}');
        break;
      default:
        lines.push(`// Line ${i + 1}: performance test`);
    }
  }
  return lines.join('\n');
}

function metric(label: string, value: string | number, title?: string) {
  return h(
    'div',
    {
      title,
      style: {
        display: 'inline-flex',
        gap: '4px',
        padding: '2px 8px',
        borderRadius: '4px',
        background: '#f0f0f0',
        fontSize: '12px',
        fontFamily: 'monospace',
      },
    },
    [
      h('span', {style: {color: 'var(--color-text-secondary)'}}, `${label}:`),
      h('strong', null, String(value)),
    ],
  );
}

const lineCounts = [100, 500, 1000, 2000, 5000];

function example(name: string, isStressTest = false): Fixture {
  return {
    name,
    layout: 'fullscreen',
    view: defineComponent({
      setup() {
        const host = ref<HTMLElement | null>(null);
        const lineCount = ref(500);
        const code = ref(generateCode(500));
        const countReady = ref(false);
        const mountTime = ref<number | null>(null);
        const latencies = ref<number[]>([]);
        let lastInput = 0;
        const avgLatency = computed(() =>
          latencies.value.length
            ? latencies.value.reduce((sum, value) => sum + value, 0) /
              latencies.value.length
            : 0,
        );
        const maxLatency = computed(() =>
          latencies.value.length ? Math.max(...latencies.value) : 0,
        );

        onMounted(() => {
          countReady.value = true;
        });
        if (isStressTest)
          watch(
            [countReady, code],
            ([ready], _, onCleanup) => {
              const win = host.value?.ownerDocument.defaultView;
              if (!ready || !win) return;
              const start = win.performance.now();
              const frame = win.requestAnimationFrame(() => {
                mountTime.value = win.performance.now() - start;
              });
              onCleanup(() => win.cancelAnimationFrame(frame));
            },
            {flush: 'post'},
          );

        function regenerate(count: number) {
          lineCount.value = count;
          code.value = generateCode(count);
          latencies.value = [];
          lastInput = 0;
        }

        function change(value: string) {
          if (!isStressTest) {
            const now =
              host.value?.ownerDocument.defaultView?.performance.now() ??
              performance.now();
            const elapsed = now - lastInput;
            if (lastInput > 0 && elapsed < 500)
              latencies.value = [...latencies.value.slice(-49), elapsed];
            lastInput = now;
          }
          code.value = value;
        }

        return () =>
          h(
            'div',
            {
              ref: host,
              style: {
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              },
            },
            [
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    gap: '8px',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  },
                },
                [
                  h(
                    'span',
                    {style: {fontSize: '13px', fontWeight: 600}},
                    'Lines:',
                  ),
                  (isStressTest ? lineCounts : lineCounts.slice(0, -1)).map(
                    (count) =>
                      h(
                        'button',
                        {
                          key: count,
                          type: 'button',
                          onClick: () => regenerate(count),
                          style: {
                            padding: '4px 10px',
                            borderRadius: '4px',
                            border:
                              lineCount.value === count
                                ? '2px solid #0066cc'
                                : '1px solid #ccc',
                            background:
                              lineCount.value === count ? '#e6f0ff' : 'white',
                            cursor: 'pointer',
                            fontSize: '12px',
                          },
                        },
                        String(count),
                      ),
                  ),
                  isStressTest
                    ? mountTime.value != null &&
                      metric(
                        'Mount',
                        `${mountTime.value.toFixed(1)}ms`,
                        'Time from rendered value update until the next animation frame',
                      )
                    : [
                        metric(
                          'Avg',
                          `${avgLatency.value.toFixed(1)}ms`,
                          'Mean time between consecutive change events',
                        ),
                        metric(
                          'Max',
                          `${maxLatency.value.toFixed(1)}ms`,
                          'Longest time between consecutive change events',
                        ),
                        metric('Samples', latencies.value.length),
                        h(
                          'span',
                          {
                            style: {
                              fontSize: '11px',
                              color: 'var(--color-text-secondary)',
                            },
                          },
                          'Type in the editor to measure time between edits',
                        ),
                      ],
                ],
              ),
              h(CodeEditor, {
                label: 'Code editor',
                value: code.value,
                onChange: change,
                language: 'typescript',
                hasLineNumbers: true,
                maxHeight: 600,
              }),
            ],
          );
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  example('StressTest', true),
  example('TypingLatency'),
];
export default stories;
