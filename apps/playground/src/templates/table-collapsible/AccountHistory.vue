<script setup lang="ts">
import {computed, useId} from 'vue';
import {Card} from '@syntrofic/core/Card';
import {Text} from '@syntrofic/core/Text';
import {dayLabel, money, windowOf, type RangeId} from './accountData';

const props = defineProps<{
  id: string;
  range: RangeId;
  day: number | null;
  liability?: boolean;
  compact?: boolean;
}>();
const emit = defineEmits<{(e: 'day-change', day: number | null): void}>();
const fillId = useId();
const values = computed(() => windowOf(props.id, props.range));
const improves = computed(() => {
  const delta = values.value.at(-1)! - values.value[0];
  return props.liability ? delta <= 0 : delta >= 0;
});
const color = computed(() => improves.value ? 'var(--color-data-categorical-green)' : 'var(--color-data-categorical-red)');
const domain = computed(() => [Math.min(...values.value), Math.max(...values.value)]);
const x = (day: number) => day / Math.max(1, values.value.length - 1) * 700;
const y = (value: number) => 100 - (value - domain.value[0]) / (domain.value[1] - domain.value[0] || 1) * 96;
const line = computed(() => values.value.map((point, day) => `${day ? 'L' : 'M'}${x(day)},${y(point)}`).join(' '));
const labels = computed(() => Array.from({length: 5}, (_, i) => dayLabel(Math.round((values.value.length - 1) * (1 - i / 4)))));
const active = computed(() => props.day == null ? undefined : values.value[props.day]);

function move(event: PointerEvent): void {
  if (props.compact) return;
  const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
  if (!bounds.width) return;
  const ratio = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
  emit('day-change', Math.round(ratio * (values.value.length - 1)));
}
function keyboard(event: KeyboardEvent): void {
  if (props.compact || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
  event.preventDefault();
  const day = (props.day ?? 0) + (event.key === 'ArrowRight' ? 1 : -1);
  emit('day-change', Math.min(values.value.length - 1, Math.max(0, day)));
}
</script>
<template>
  <div :class="compact ? 'account-sparkline' : 'account-history'"
    :tabindex="compact ? undefined : 0"
    :aria-label="compact ? undefined : 'Account history. Use arrow keys to inspect days.'"
    @pointermove="move" @pointerleave="emit('day-change', null)"
    @keydown="keyboard" @blur="emit('day-change', null)">
    <svg viewBox="0 0 700 104" preserveAspectRatio="none" aria-hidden="true">
      <defs v-if="!compact">
        <linearGradient :id="fillId" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" :stop-color="color" stop-opacity="0.2" />
          <stop offset="100%" :stop-color="color" stop-opacity="0" />
        </linearGradient>
      </defs>
      <path v-if="!compact" :d="`${line} L700,104 L0,104 Z`" :fill="`url(#${fillId})`" />
      <path v-if="!compact" :d="`M0,${y(values[0])} H700`" stroke="var(--color-border)"
        stroke-dasharray="3 3" vector-effect="non-scaling-stroke" />
      <path :d="line" fill="none" :stroke="color" stroke-width="1.5" vector-effect="non-scaling-stroke" />
      <circle v-if="!compact && day != null && active != null" :cx="x(day)" :cy="y(active)" r="3" :fill="color" />
    </svg>
    <div v-if="!compact" class="account-history__labels"><span v-for="label in labels" :key="label">{{ label }}</span></div>
    <div v-if="!compact && day != null && active != null" class="account-history__reading">
      <Card :padding="3">
        <Text type="supporting" color="secondary">{{ dayLabel(values.length - 1 - day) }}</Text>
        <Text weight="semibold" has-tabular-numbers>{{ money(active) }}</Text>
      </Card>
    </div>
  </div>
</template>
<style scoped>
.account-history { height: 132px; min-width: 0; position: relative; }
.account-history svg { width: 100%; height: 108px; }
.account-history__labels { display: flex; justify-content: space-between; color: var(--color-text-secondary); font-size: var(--type-scale-2-font-size); }
.account-history__reading { position: absolute; top: 0; inset-inline-end: 0; pointer-events: none; }
.account-sparkline { width: 52px; height: 20px; }
.account-sparkline svg { width: 100%; height: 100%; }
</style>
