<script setup lang="ts">
import {computed, ref} from 'vue';
import {Text} from '@syntrofic/core/Text';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {dailyUptime, dayDate, dayFormat, hashId, UPTIME_DAYS, uptimeFormat, uptimeStatus} from './comparisonData';

const props = defineProps<{modelId: string}>();
const active = ref<number | null>(null);
const days = computed(() => dailyUptime(hashId(props.modelId), UPTIME_DAYS).map((uptime, index) => ({
  uptime, date: dayFormat.format(dayDate(index)), ...uptimeStatus(uptime),
})));
const average = computed(() => days.value.reduce((sum, day) => sum + day.uptime, 0) / days.value.length);
const tally = computed(() => ['Operational', 'Degraded', 'Outage']
  .map(status => ({status, count: days.value.filter(day => day.status === status).length}))
  .filter(item => item.count > 0).map(item => `${item.count} ${item.status.toLowerCase()}`).join(', '));
const current = computed(() => active.value == null ? undefined : days.value[active.value]);

function move(event: KeyboardEvent): void {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  active.value = Math.max(0, Math.min(UPTIME_DAYS - 1, (active.value ?? 0) + (event.key === 'ArrowRight' ? 1 : -1)));
}
</script>
<template>
  <div class="comparison-uptime">
    <VisuallyHidden>Last {{ UPTIME_DAYS }} days: {{ tally }}.</VisuallyHidden>
    <div class="comparison-uptime__reading">
      <Text v-if="current" type="supporting" color="secondary">{{ current.date }} · {{ current.status }}</Text>
      <Text type="large" has-tabular-numbers weight="normal">{{ uptimeFormat.format(current?.uptime ?? average) }}%</Text>
    </div>
    <div class="comparison-uptime__strip" tabindex="0" aria-label="Daily uptime. Use arrow keys to inspect days."
      @keydown="move" @pointerleave="active = null" @blur="active = null">
      <span v-for="(day, index) in days" :key="day.date" :style="{backgroundColor: day.color}"
        :class="{'comparison-uptime__selected': index === active}" @pointerenter="active = index" />
    </div>
  </div>
</template>
<style scoped>
.comparison-uptime { display: flex; flex-direction: column; gap: var(--spacing-1); }
.comparison-uptime__reading { min-height: 24px; display: flex; gap: var(--spacing-1); justify-content: end; align-items: center; }
.comparison-uptime__strip { display: grid; grid-template-columns: repeat(30, minmax(2px, 1fr)); height: 28px; gap: 2px; }
.comparison-uptime__strip span { border-radius: var(--radius-xs); }
.comparison-uptime__selected { outline: var(--border-width) solid var(--color-text-primary); }
</style>
