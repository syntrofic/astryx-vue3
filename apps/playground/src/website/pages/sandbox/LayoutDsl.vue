<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, onBeforeUnmount, ref} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Banner} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {checkExpression, expandExpression} from './layout-dsl-vendor/xle/browser.mjs';
import type {CheckResult, ExpandResult} from './layout-dsl-vendor/xle/browser';
import {XLE_CATEGORIES, XLE_EXAMPLES, type XLEExample} from './layoutDslExamples';
import sourceData from './layoutDslRegistry.generated.json';

type Surface = 'auto' | 'compact' | 'outline';
const first = XLE_EXAMPLES[0]!;
const expression = ref(first.expr);
const surface = ref<Surface>('auto');
const query = ref('');
const active = ref(first.label);
const copyStatus = ref('');
let resetCopy: ReturnType<typeof setTimeout> | undefined;

const options = {blocks: sourceData.blocks, form: 'auto' as const};
const check = computed<CheckResult>(() => checkExpression(expression.value, sourceData.registry, options));
const valid = computed(() => Boolean(check.value.ok && check.value.valid));
const expanded = computed<ExpandResult | null>(() => valid.value ? expandExpression(expression.value, sourceData.registry, {
  ...options, name: 'PlaygroundLayout',
}) as ExpandResult : null);
const output = computed(() => expanded.value?.ok ? expanded.value.code : '');

function countTokens(value: string): number {
  // The upstream editor's fallback when its optional BPE bundle is unavailable.
  return value.match(/\w+|[^\s\w]/g)?.length ?? 0;
}

const inputCount = computed(() => countTokens(expression.value));
const outputCount = computed(() => countTokens(output.value));
const stats = computed(() => [
  {label: 'XLE input · est.', value: `${inputCount.value} tok`, detail: `${expression.value.length} chars`},
  {label: 'Output TSX · est.', value: `${outputCount.value} tok`, detail: output.value ? `${output.value.length} chars` : '—'},
  {label: 'Expansion', value: inputCount.value && outputCount.value ? `${(outputCount.value / inputCount.value).toFixed(1)}×` : '—',
    detail: 'output ÷ input'},
]);
const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase();
  return XLE_EXAMPLES.filter(item => [item.label, item.category, item.expr].some(value => value.toLowerCase().includes(needle)));
});
const groups = computed(() => XLE_CATEGORIES.map(category => ({
  category, examples: filtered.value.filter(item => item.category === category),
})).filter(group => group.examples.length));
const status = computed(() => {
  const current = check.value;
  if (!current.ok) return 'Parse error';
  if (valid.value) return `Valid · ${current.form}`;
  return `${current.errors.length} error${current.errors.length === 1 ? '' : 's'}`;
});

function switchSurface(value: string): void {
  if (value !== 'auto' && value !== 'compact' && value !== 'outline') return;
  surface.value = value;
  if (!valid.value || value === 'auto') return;
  const converted = check.value[value];
  if (converted) expression.value = converted;
}
function pick(example: XLEExample): void {
  expression.value = example.expr;
  active.value = example.label;
  surface.value = 'auto';
}
async function copy(): Promise<void> {
  if (!output.value) return;
  clearTimeout(resetCopy);
  try {
    await navigator.clipboard.writeText(output.value);
    copyStatus.value = 'Copied!';
  } catch {
    copyStatus.value = 'Clipboard unavailable';
  }
  resetCopy = setTimeout(() => { copyStatus.value = ''; }, 1500);
}
onBeforeUnmount(() => clearTimeout(resetCopy));
</script>

<template>
  <VStack :gap="4" class="layout-dsl">
    <VStack :gap="1">
      <Heading :level="2">Layout DSL</Heading>
      <Text type="supporting">
        Write a compressed layout expression (compact XLE or indented outline XLO). The browser validates against the
        Astryx Core registry and updates the expanded TSX and token estimates below.
      </Text>
    </VStack>
    <SegmentedControl label="Surface" size="sm" :value="surface" :on-change="switchSurface">
      <SegmentedControlItem value="auto" label="Auto" />
      <SegmentedControlItem value="compact" label="Compact (XLE)" />
      <SegmentedControlItem value="outline" label="Outline (XLO)" />
    </SegmentedControl>
    <textarea v-model="expression" class="layout-dsl__editor" aria-label="Layout expression" :spellcheck="false" />
    <HStack :gap="2" align="center" wrap="wrap">
      <Button variant="primary" size="sm" :label="copyStatus === 'Copied!' ? copyStatus : 'Copy expanded TSX'"
        :is-disabled="!output" :on-click="copy" />
      <Badge :variant="valid ? 'success' : 'error'" :label="status" />
      <Badge v-if="valid && check.warnings.length" variant="warning" :label="`${check.warnings.length} warning`" />
      <Text v-if="copyStatus && copyStatus !== 'Copied!'" type="supporting" role="status">{{ copyStatus }}</Text>
    </HStack>
    <HStack :gap="2" wrap="wrap" class="layout-dsl__metrics">
      <VStack v-for="metric in stats" :key="metric.label" class="layout-dsl__metric">
        <Text type="supporting">{{ metric.label }}</Text>
        <Text weight="semibold" class="layout-dsl__value">{{ metric.value }}</Text>
        <Text type="supporting">{{ metric.detail }}</Text>
      </VStack>
    </HStack>
    <VStack v-if="!valid && check.errors.length" :gap="1">
      <Banner v-for="(issue, index) in check.errors" :key="index" status="error"
        :title="issue.formatted + (issue.suggestions?.length ? ` — did you mean: ${issue.suggestions.join(', ')}?` : '')" />
    </VStack>
    <VStack v-if="expanded?.ok" :gap="1">
      <HStack :gap="2" align="center" wrap="wrap">
        <Text type="label">Rendered source (TSX)</Text>
        <Text v-if="expanded.componentsUsed.length" type="supporting">
          {{ expanded.componentsUsed.length }} components{{ expanded.states ? ` · ${expanded.states} state hooks` : '' }}{{ expanded.todos.length ? ` · ${expanded.todos.length} TODO` : '' }}
        </Text>
      </HStack>
      <pre class="layout-dsl__source">{{ expanded.code }}</pre>
    </VStack>
    <VStack v-if="valid" :gap="1">
      <Text type="label">Canonical forms</Text>
      <pre class="layout-dsl__echo">{{ `compact:\n${check.compact}\n\noutline:\n${check.outline}` }}</pre>
    </VStack>
    <VStack :gap="1">
      <HStack :gap="2" align="center" justify="between">
        <Text type="label">Examples</Text>
        <Text type="supporting">{{ filtered.length }} of {{ XLE_EXAMPLES.length }}</Text>
      </HStack>
      <input v-model="query" class="layout-dsl__search" type="search" aria-label="Search examples"
        placeholder="Search examples (label, category, or expression)…" />
      <div class="layout-dsl__browser">
        <div v-for="group in groups" :key="group.category">
          <div class="layout-dsl__category">{{ group.category }}</div>
          <button v-for="example in group.examples" :key="example.label" type="button" class="layout-dsl__row"
            :aria-pressed="example.label === active" @click="pick(example)">
            <span class="layout-dsl__example">
              <span class="layout-dsl__example-label">{{ example.label }}</span>
              <span class="layout-dsl__example-expr">{{ example.expr.replace(/\n/g, ' ⏎ ') }}</span>
            </span>
            <span class="layout-dsl__example-count">{{ countTokens(example.expr) }} tok</span>
          </button>
        </div>
        <Text v-if="!groups.length" type="supporting" class="layout-dsl__empty">No examples match your search.</Text>
      </div>
    </VStack>
  </VStack>
</template>

<style scoped>
.layout-dsl { width: 100%; max-width: 880px; min-width: 0; margin-inline: auto; padding: var(--spacing-6); }
.layout-dsl__editor, .layout-dsl__search, .layout-dsl__source, .layout-dsl__browser {
  border: 1px solid var(--color-border); border-radius: var(--radius-inner);
  color: var(--color-text-primary); background: var(--color-background-body);
}
.layout-dsl__editor, .layout-dsl__search { width: 100%; padding: var(--spacing-2); }
.layout-dsl__editor, .layout-dsl__source, .layout-dsl__echo, .layout-dsl__example-expr {
  font-family: var(--font-family-code, monospace);
}
.layout-dsl__editor { min-height: 120px; line-height: 1.6; padding: var(--spacing-3); resize: vertical; tab-size: 2; }
.layout-dsl__metrics { align-items: stretch; }
.layout-dsl__metric {
  flex: 1; min-width: 96px; padding: var(--spacing-2);
  border: 1px solid var(--color-border); border-radius: var(--radius-inner); background: var(--color-background-muted);
}
.layout-dsl__value, .layout-dsl__example-count { font-variant-numeric: tabular-nums; }
.layout-dsl__source, .layout-dsl__echo { margin: 0; font-size: 12px; }
.layout-dsl__source { max-height: 360px; overflow: auto; padding: var(--spacing-3); }
.layout-dsl__echo { white-space: pre-wrap; overflow: auto; padding: var(--spacing-2); background: var(--color-background-muted); color: var(--color-text-secondary); }
.layout-dsl__browser { max-height: 320px; overflow-y: auto; }
.layout-dsl__category { position: sticky; top: 0; padding: var(--spacing-1) var(--spacing-2); text-transform: uppercase;
  letter-spacing: 0.05em; font-size: 10px; border-bottom: 1px solid var(--color-border); background: var(--color-background-muted); }
.layout-dsl__row { display: flex; justify-content: space-between; align-items: center; gap: var(--spacing-2);
  width: 100%; text-align: start; padding: var(--spacing-1) var(--spacing-2); color: var(--color-text-primary);
  background: transparent; border: 0; border-bottom: 1px solid var(--color-border); cursor: pointer; }
.layout-dsl__row:hover, .layout-dsl__row[aria-pressed='true'] { background: var(--color-background-muted); }
.layout-dsl__example { display: grid; min-width: 0; }
.layout-dsl__example-label { font-size: 13px; font-weight: 600; }
.layout-dsl__example-expr { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.layout-dsl__example-expr, .layout-dsl__example-count { font-size: 11px; color: var(--color-text-secondary); }
.layout-dsl__example-count { flex-shrink: 0; }
.layout-dsl__empty { padding: var(--spacing-2); }
@media (max-width: 640px) {
  .layout-dsl { padding-inline: 0; }
}
</style>
