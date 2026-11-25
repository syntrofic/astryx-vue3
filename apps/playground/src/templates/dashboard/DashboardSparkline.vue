<script setup lang="ts">
import {computed} from 'vue';

const props = defineProps<{data: number[]}>();
const points = computed(() => {
  const max = Math.max(0, ...props.data);
  // The implicit numeric axis fits five adaptive ticks starting at zero.
  const roughStep = max / 4;
  const exponent = Math.floor(Math.log10(roughStep));
  const increment = 10 ** (exponent + 1) * (exponent === 0 ? 0.1 : 0.05);
  const upper = max > 0 ? Math.ceil(roughStep / increment) * increment * 4 : 1;
  const steps = props.data.length - 1;
  return props.data.map((value, index) => `${steps > 0 ? index * 100 / steps : 50},${35 - value / upper * 30}`).join(' ');
});
</script>

<template>
  <div class="sparkline" aria-hidden="true">
    <svg viewBox="0 0 100 40" preserveAspectRatio="none">
      <polyline :points="points" fill="none" stroke="var(--color-data-categorical-blue, #0171E3)"
        stroke-width="1.5" vector-effect="non-scaling-stroke" />
    </svg>
  </div>
</template>

<style scoped>
.sparkline {
  height: 40px;
  padding-inline: 5px;
}

.sparkline svg {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
