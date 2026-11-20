<script setup lang="ts">
import { computed, inject, useTemplateRef } from 'vue'
import {
  DatePickerRoot, DatePickerAnchor, DatePickerField, DatePickerTrigger,
  DatePickerContent, type DateValue,
} from 'reka-ui'
import { focusPeriodOnOpen, pickerCalendarOptions, type DatePickerOptions } from '../internal/date-controls'
import { dialogContainer } from '../internal/dialog-container'
import { useTextControl, type TextControlProps } from '../internal/field'
import { onFormReset } from '../internal/form-reset'
import SCalendar from './SCalendar.vue'
import SDateInputGroup from './SDateInputGroup.vue'
import SLabel from './SLabel.vue'
import SDescription from './SDescription.vue'
import SFieldError from './SFieldError.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<TextControlProps & DatePickerOptions & {
  name?: string
}>(), { triggerText: 'Calendar', triggerLabel: 'Choose date', fixedWeeks: true, closeOnSelect: true, pagedNavigation: undefined })
const value = defineModel<DateValue>()
const placeholder = defineModel<DateValue>('placeholder')
const open = defineModel<boolean>('open', { default: false })
const initial = value.value
const container = inject(dialogContainer, null)
const root = useTemplateRef<HTMLDivElement>('field')
const { id, hintId, errorId, disabled, required, invalid, controlAttrs } = useTextControl(props, 'sy-date-picker')
const calendar = computed(() => pickerCalendarOptions(props, value.value))
onFormReset(() => root.value?.querySelector('input') ?? null, () => { value.value = initial })

function updateCalendar(date: DateValue | DateValue[] | undefined) {
  if (!Array.isArray(date)) value.value = date
}
</script>

<template>
  <div ref="field" class="sy-field" :data-invalid="invalid">
    <SLabel v-if="label" :id="`${id}-label`" :for="id">{{ label }}</SLabel>
    <DatePickerRoot
      :id="id"
      v-model="value"
      v-model:placeholder="placeholder"
      v-model:open="open"
      :name="name"
      :required="required"
      :disabled="disabled"
      :readonly="readonly"
      :min-value="minValue"
      :max-value="maxValue"
      :default-placeholder="defaultPlaceholder"
      :locale="locale"
      :dir="dir"
      :granularity="granularity"
      :hide-time-zone="hideTimeZone"
      :hour-cycle="hourCycle"
      :step="step"
      :is-date-unavailable="isDateUnavailable"
      :close-on-select="closeOnSelect"
    >
      <DatePickerAnchor as-child>
        <div class="sy-date-control sy-date-control--picker" :data-disabled="disabled || undefined" :dir="dir">
          <DatePickerField
            v-slot="{ segments }"
            v-bind="controlAttrs()"
            class="sy-date-control__field"
            :aria-labelledby="label ? `${id}-label` : undefined"
            :aria-required="required"
          >
            <SDateInputGroup :segments="segments" :locale="locale" />
          </DatePickerField>
          <DatePickerTrigger class="sy-field-action sy-calendar-trigger" :aria-label="triggerLabel">
            <slot name="trigger">{{ triggerText }}</slot>
          </DatePickerTrigger>
        </div>
      </DatePickerAnchor>
      <DatePickerContent
        class="sy-floating-panel sy-calendar-popup"
        :portal="{ disabled: !container, to: container ?? undefined }"
        :update-position-strategy="container ? 'always' : 'optimized'"
        :side="side ?? 'bottom'"
        :align="align ?? 'start'"
        :side-offset="6"
        :collision-padding="8"
        @open-auto-focus="focusPeriodOnOpen"
        @escape-key-down.prevent="open = false"
      >
        <SCalendar
          v-bind="calendar"
          :model-value="value"
          v-model:placeholder="placeholder"
          :label="label"
          :disabled="disabled"
          :invalid="invalid"
          @update:model-value="updateCalendar"
        >
          <template v-if="$slots.indicator" #indicator="day"><slot name="indicator" v-bind="day" /></template>
        </SCalendar>
      </DatePickerContent>
    </DatePickerRoot>
    <SDescription v-if="description" :id="hintId">{{ description }}</SDescription>
    <SFieldError v-if="error" :id="errorId">{{ error }}</SFieldError>
  </div>
</template>
