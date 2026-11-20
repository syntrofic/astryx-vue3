<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui'
import { measurementBounds } from '../internal/measurement'
import { onFormReset } from '../internal/form-reset'
import SMotionText from './SMotionText.vue'

export interface SliderMark {
  value: number
  label?: string
}

const props = withDefaults(defineProps<{
  label?: string
  name?: string
  formatOptions?: Intl.NumberFormatOptions
  locale?: string
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  orientation?: 'horizontal' | 'vertical'
  dir?: 'ltr' | 'rtl'
  inverted?: boolean
  minStepsBetweenThumbs?: number
  marks?: readonly SliderMark[]
  showSteps?: boolean
  showValue?: boolean
  thumbLabels?: readonly string[]
}>(), { step: 1, orientation: 'horizontal', dir: 'ltr', showValue: true })
const emit = defineEmits<{ commit: [value: number | number[]] }>()
const model = defineModel<number | number[]>()
const initial = Array.isArray(model.value) ? [...model.value] : model.value
const root = useTemplateRef<HTMLDivElement>('field')
const labelId = `sy-slider-${useId()}`
const bounds = computed(() => measurementBounds(props.min, props.max))
const stepSize = computed(() => Number.isFinite(props.step) && props.step > 0 ? props.step : 1)
const sliding = ref(false)
const formatter = computed(() => new Intl.NumberFormat(props.locale ?? 'en', props.formatOptions))
const values = computed(() => {
  const { lower, upper } = bounds.value
  const source = Array.isArray(model.value) && model.value.length ? model.value : [model.value ?? lower]
  return source.map(value => typeof value === 'number' && Number.isFinite(value) ? Math.min(upper, Math.max(lower, value)) : lower).sort((a, b) => a - b)
})
const display = computed(() => values.value.map(value => formatter.value.format(value)).join(' – '))
const visibleMarks = computed(() => (props.marks ?? []).filter(mark => (
  Number.isFinite(mark.value) && mark.value >= bounds.value.lower && mark.value <= bounds.value.upper
)))
const steps = computed(() => {
  const { lower, upper } = bounds.value
  const count = Math.floor((upper - lower) / stepSize.value + 1e-8) + 1
  return props.showSteps && count <= 1000
    ? Array.from({ length: count }, (_, index) => Number((lower + index * stepSize.value).toPrecision(14)))
    : []
})

function point(value: number) {
  const ratio = (value - bounds.value.lower) / (bounds.value.upper - bounds.value.lower)
  const reversed = props.orientation === 'vertical' ? !props.inverted : (props.dir === 'rtl') !== props.inverted
  return `${(reversed ? 1 - ratio : ratio) * 100}%`
}

function isFilled(value: number) {
  const start = values.value.length === 1 ? bounds.value.lower : values.value[0]
  return value >= start && value <= values.value[values.value.length - 1]
}

function unwrap(value: number[]) {
  return Array.isArray(model.value) ? value : value[0]
}

onFormReset(() => root.value?.querySelector('input') ?? null, () => { model.value = initial })
</script>

<template>
  <div ref="field" class="sy-slider-field" :data-orientation="orientation" :data-disabled="disabled || undefined">
    <div v-if="label || $slots.label || showValue" class="sy-measure__caption">
      <span :id="labelId"><slot name="label">{{ label }}</slot></span>
      <span v-if="showValue" class="sy-measure__value" aria-hidden="true">
        <slot name="value" :text="display" :values="values"><SMotionText :value="display" motion="roll" /></slot>
      </span>
    </div>
    <div class="sy-slider-field__rail">
      <SliderRoot
        class="sy-slider"
        :model-value="values"
        :name="name"
        :min="bounds.lower"
        :max="bounds.upper"
        :step="stepSize"
        :min-steps-between-thumbs="minStepsBetweenThumbs"
        :disabled="disabled"
        :orientation="orientation"
        :dir="dir"
        :inverted="inverted"
        :data-sliding="sliding || undefined"
        thumb-alignment="overflow"
        @pointerdown.left="sliding = !disabled"
        @pointerup="sliding = false"
        @pointercancel="sliding = false"
        @lostpointercapture="sliding = false"
        @update:model-value="$event && (model = unwrap($event))"
        @value-commit="emit('commit', unwrap($event))"
      >
        <SliderTrack class="sy-slider__track">
          <SliderRange class="sy-slider__fill" />
          <span
            v-for="value in steps"
            :key="value"
            class="sy-slider__step"
            :data-filled="isFilled(value) || undefined"
            :style="{ '--sy-slider-point': point(value) }"
            aria-hidden="true"
          />
        </SliderTrack>
        <SliderThumb
          v-for="(value, index) in values"
          :key="index"
          class="sy-slider__thumb"
          :aria-label="thumbLabels?.[index]"
          :aria-labelledby="!thumbLabels?.[index] && (label || $slots.label) ? labelId : undefined"
          :aria-valuetext="formatter.format(value)"
          :aria-disabled="disabled || undefined"
        />
      </SliderRoot>
      <span v-if="visibleMarks.length" class="sy-slider__marks" aria-hidden="true">
        <span
          v-for="(mark, index) in visibleMarks"
          :key="index"
          class="sy-slider__mark"
          :style="{ '--sy-slider-point': point(mark.value) }"
          :data-filled="isFilled(mark.value) || undefined"
        >{{ mark.label ?? formatter.format(mark.value) }}</span>
      </span>
    </div>
  </div>
</template>
