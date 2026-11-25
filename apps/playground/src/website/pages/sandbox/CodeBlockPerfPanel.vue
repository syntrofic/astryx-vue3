<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, onMounted, onUnmounted, ref, shallowRef} from 'vue';
import {Badge, type BadgeVariant} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {generateCode} from './codeblockPerfFixture';

const props = defineProps<{mode: 'ranges' | 'spans'; label: string; lineCount: number}>();
const code = computed(() => generateCode(props.lineCount));
const ready = ref(false);
const supportsRanges = ref(true);
const viewport = shallowRef<HTMLElement | null>(null);
const renders = ref(0);
const mount = ref<number | null>(null);
const render = ref<number | null>(null);
const fps = ref<number | null>(null);
const drops = ref(0);
const scrolling = ref(false);
let renderFrame = 0;
let pendingMount = 0;
let scrollFrame = 0;

function measureCommit(): void {
  const committedAt = performance.now();
  renders.value++;
  cancelAnimationFrame(renderFrame);
  renderFrame = requestAnimationFrame(now => {
    const elapsed = Math.max(0, now - committedAt);
    mount.value ??= elapsed;
    render.value = elapsed;
  });
}

function runScroll(): void {
  if (scrolling.value) return;
  const container = viewport.value?.querySelector<HTMLElement>('[style*="max-height"]') ??
    viewport.value?.querySelector<HTMLElement>('pre');
  if (!container || container.scrollHeight <= container.clientHeight) return;
  scrolling.value = true;
  container.scrollTop = 0;
  fps.value = null;
  drops.value = 0;
  const distance = container.scrollHeight - container.clientHeight;
  const start = performance.now();
  let previous = start;
  let frames = 0;
  let lost = 0;
  function tick(now: number): void {
    if (!container) return;
    const elapsed = Math.max(0, now - start);
    const progress = Math.min(elapsed / 2000, 1);
    container.scrollTop = distance * (1 - (1 - progress) ** 3);
    frames++;
    if (now - previous > 20) lost++;
    previous = now;
    if (progress < 1) scrollFrame = requestAnimationFrame(tick);
    else {
      fps.value = Math.round(frames * 1000 / elapsed);
      drops.value = lost;
      scrolling.value = false;
    }
  }
  scrollFrame = requestAnimationFrame(tick);
}
function reading(label: string, value: number | null, unit = '', tone: BadgeVariant = 'neutral') {
  return {label, text: value == null ? '—' : `${value.toFixed(1)}${unit}`, tone};
}
function latencyTone(value: number | null, good: number, warn: number): BadgeVariant {
  return value == null ? 'neutral' : value <= good ? 'green' : value <= warn ? 'orange' : 'red';
}
const metrics = computed(() => [
  reading('mount', mount.value, 'ms', latencyTone(mount.value, 50, 200)),
  reading('render', render.value, 'ms', latencyTone(render.value, 16, 50)),
  reading('renders', renders.value),
  reading('scroll fps', fps.value, '', fps.value == null ? 'neutral' : fps.value >= 120 ? 'green' : fps.value >= 55 ? 'orange' : 'red'),
  reading('drops', drops.value),
]);
onMounted(() => {
  supportsRanges.value = typeof CSS !== 'undefined' && 'highlights' in CSS && 'Highlight' in window;
  pendingMount = requestAnimationFrame(() => { ready.value = true; });
});
onUnmounted(() => {
  cancelAnimationFrame(pendingMount);
  cancelAnimationFrame(renderFrame);
  cancelAnimationFrame(scrollFrame);
});
</script>

<template>
  <VStack v-if="ready" :gap="3" class="codeblock-perf-panel">
    <HStack :gap="2" v-align="center"><Text type="label">{{ label }}</Text><Badge :label="mode" /></HStack>
    <Text v-if="mode === 'ranges' && !supportsRanges" type="supporting" role="status">
      CSS Highlight API is unavailable in this browser.
    </Text>
    <Card :padding="3">
      <HStack :gap="3" v-align="center" wrap="wrap">
        <HStack v-for="metric in metrics" :key="metric.label" :gap="1" v-align="center">
          <Badge :variant="metric.tone" :label="metric.label" /><Text type="code">{{ metric.text }}</Text>
        </HStack>
        <Button size="sm" variant="secondary" label="Scroll test" :is-disabled="scrolling" :on-click="runScroll" />
      </HStack>
    </Card>
    <div ref="viewport" class="codeblock-perf-panel__viewport">
      <CodeBlock :code="code" language="typescript" :title="`${lineCount.toLocaleString()} lines`" has-line-numbers
        :max-height="500" :highlight-mode="mode" @vue:mounted="measureCommit" @vue:updated="measureCommit" />
    </div>
  </VStack>
</template>

<style scoped>
.codeblock-perf-panel, .codeblock-perf-panel__viewport { min-inline-size: 0; }
.codeblock-perf-panel__viewport { overflow-inline: auto; }
</style>
