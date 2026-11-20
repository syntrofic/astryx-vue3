<script setup lang="ts">
import { computed, useId } from 'vue'
import { useMeasurement, type MeasurementProps } from './measurement'
import SMotionText from '../components/SMotionText.vue'

const props = withDefaults(defineProps<MeasurementProps & {
  role: 'progressbar' | 'meter'
  indeterminate?: boolean
}>(), { size: 'md', tone: 'accent', showValue: true })
const labelId = `sy-measure-${useId()}`
const { value, display, bars, aria } = useMeasurement(props, props.role === 'progressbar', props.role === 'progressbar')
const pending = computed(() => props.role === 'progressbar' && (props.indeterminate || value.value === undefined))
</script>

<template>
  <div
    class="sy-measure"
    :role="role"
    :aria-labelledby="label || $slots.label ? labelId : undefined"
    v-bind="aria"
    :aria-valuenow="pending ? undefined : aria['aria-valuenow']"
    :aria-valuetext="pending ? undefined : aria['aria-valuetext']"
    :data-size="size"
    :data-tone="tone"
    :data-indeterminate="pending || undefined"
    :style="bars"
  >
    <div v-if="label || $slots.label || showValue" class="sy-measure__caption">
      <span :id="labelId"><slot name="label">{{ label }}</slot></span>
      <div v-if="showValue" class="sy-measure__value" aria-hidden="true">
        <slot name="value" :text="display" :value="value" :indeterminate="pending">
          <SMotionText :value="pending ? ' ' : display" motion="roll" />
        </slot>
      </div>
    </div>
    <div class="sy-measure__track" aria-hidden="true">
      <div class="sy-measure__fill" />
    </div>
  </div>
</template>
