<script setup lang="ts">
import { inject, useTemplateRef } from 'vue'
import {
  DatePickerRoot, DatePickerAnchor, DatePickerField, DatePickerTrigger,
  DatePickerContent, DatePickerCalendar, type DateValue,
} from 'reka-ui'
import type { DatePickerOptions } from '../internal/date-controls'
import { dialogContainer } from '../internal/dialog-container'
import { useTextControl, type TextControlProps } from '../internal/field'
import { onFormReset } from '../internal/form-reset'
import SCalendarPanel from '../internal/SCalendarPanel.vue'
import SDateInputGroup from './SDateInputGroup.vue'
import SLabel from './SLabel.vue'
import SDescription from './SDescription.vue'
import SFieldError from './SFieldError.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<TextControlProps & DatePickerOptions & {
  name?: string
}>(), { triggerText: 'Calendar', triggerLabel: 'Choose date', fixedWeeks: true, closeOnSelect: true })
const value = defineModel<DateValue>()
const placeholder = defineModel<DateValue>('placeholder')
const open = defineModel<boolean>('open', { default: false })
const initial = value.value
const container = inject(dialogContainer, null)
const root = useTemplateRef<HTMLDivElement>('field')
const { id, hintId, errorId, disabled, required, invalid, controlAttrs } = useTextControl(props, 'sy-date-picker')
onFormReset(() => root.value?.querySelector('input') ?? null, () => { value.value = initial })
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
      :fixed-weeks="fixedWeeks"
      :number-of-months="numberOfMonths"
      :week-starts-on="weekStartsOn"
      :weekday-format="weekdayFormat"
      :paged-navigation="pagedNavigation"
      :prevent-deselect="preventDeselect"
      :is-date-disabled="isDateDisabled"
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
        @escape-key-down.prevent="open = false"
      >
        <DatePickerCalendar v-slot="{ date, grid, weekDays, locale: calendarLocale }" class="sy-calendar">
          <SCalendarPanel
            :date="date"
            :grid="grid"
            :week-days="weekDays"
            :locale="calendarLocale"
            :dir="dir"
            :min-value="minValue"
            :max-value="maxValue"
            :year-picker="yearPicker"
            :navigation-labels="navigationLabels"
            @navigate="placeholder = $event"
          >
            <template v-if="$slots.indicator" #indicator="day"><slot name="indicator" v-bind="day" /></template>
          </SCalendarPanel>
        </DatePickerCalendar>
      </DatePickerContent>
    </DatePickerRoot>
    <SDescription v-if="description" :id="hintId">{{ description }}</SDescription>
    <SFieldError v-if="error" :id="errorId">{{ error }}</SFieldError>
  </div>
</template>
