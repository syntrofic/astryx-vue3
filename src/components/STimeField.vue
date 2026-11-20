<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { TimeFieldRoot, type TimeValue } from 'reka-ui'
import type { DateFormatOptions } from '../internal/date-controls'
import { useTextControl, type TextControlProps } from '../internal/field'
import { onFormReset } from '../internal/form-reset'
import SDateInputGroup from './SDateInputGroup.vue'
import SLabel from './SLabel.vue'
import SDescription from './SDescription.vue'
import SFieldError from './SFieldError.vue'

defineOptions({ inheritAttrs: false })
const props = defineProps<TextControlProps & DateFormatOptions & {
  name?: string
  minValue?: TimeValue
  maxValue?: TimeValue
  defaultPlaceholder?: TimeValue
  granularity?: 'hour' | 'minute' | 'second'
}>()
const value = defineModel<TimeValue>()
const placeholder = defineModel<TimeValue>('placeholder')
const initial = value.value
const root = useTemplateRef<HTMLDivElement>('field')
const { id, hintId, errorId, disabled, required, invalid, controlAttrs } = useTextControl(props, 'sy-time')
onFormReset(() => root.value?.querySelector('input') ?? null, () => { value.value = initial })
</script>

<template>
  <div ref="field" class="sy-field" :data-invalid="invalid">
    <SLabel v-if="label" :id="`${id}-label`" :for="id">{{ label }}</SLabel>
    <TimeFieldRoot
      v-slot="{ segments }"
      v-model="value"
      v-model:placeholder="placeholder"
      v-bind="controlAttrs()"
      :id="id"
      class="sy-date-control"
      :aria-labelledby="label ? `${id}-label` : undefined"
      :aria-required="required"
      :name="name"
      :disabled="disabled"
      :required="required"
      :readonly="readonly"
      :min-value="minValue"
      :max-value="maxValue"
      :default-placeholder="defaultPlaceholder"
      :granularity="granularity"
      :hide-time-zone="hideTimeZone"
      :hour-cycle="hourCycle"
      :step="step"
      :step-snapping="stepSnapping"
      :locale="locale"
      :dir="dir"
    >
      <SDateInputGroup kind="time" :segments="segments" :locale="locale" />
    </TimeFieldRoot>
    <SDescription v-if="description" :id="hintId">{{ description }}</SDescription>
    <SFieldError v-if="error" :id="errorId">{{ error }}</SFieldError>
  </div>
</template>
