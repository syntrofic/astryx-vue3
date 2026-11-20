<script setup lang="ts">
import { computed, inject, useTemplateRef } from 'vue'
import {
  DateRangePickerRoot, DateRangePickerAnchor, DateRangePickerField, DateRangePickerTrigger,
  DateRangePickerContent, DateRangePickerCalendar, type DateValue, type DateRange,
} from 'reka-ui'
import type { DatePickerOptions, RangeOptions } from '../internal/date-controls'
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
  startLabel?: string
  endLabel?: string
} & RangeOptions>(), { triggerText: 'Calendar', triggerLabel: 'Choose date', fixedWeeks: true, closeOnSelect: true, startLabel: 'Start date', endLabel: 'End date' })
const value = defineModel<DateRange>()
const emptyRange: DateRange = { start: undefined, end: undefined }
const placeholder = defineModel<DateValue>('placeholder')
const open = defineModel<boolean>('open', { default: false })
const initial = value.value
const container = inject(dialogContainer, null)
const root = useTemplateRef<HTMLDivElement>('field')
const { id, hintId, errorId, disabled, required, invalid, controlAttrs } = useTextControl(props, 'sy-range-picker')
onFormReset(() => root.value?.querySelector('input') ?? null, () => { value.value = initial })

const emit = defineEmits<{ 'start-change': [date: DateValue | undefined] }>()
const serialized = computed(() => {
  const { start, end } = value.value ?? {}
  return start && end && start.compare(end) <= 0 ? `${start.toString()}/${end.toString()}` : ''
})
function focusStart() {
  root.value?.querySelector<HTMLElement>('.sy-date-control__field [role="spinbutton"]')?.focus()
}
</script>

<template>
  <div ref="field" class="sy-field" :data-invalid="invalid">
    <SLabel v-if="label" :id="`${id}-label`" :for="id">{{ label }}</SLabel>
    <DateRangePickerRoot
      :id="id"
      :model-value="value ?? emptyRange"
      v-model:placeholder="placeholder"
      v-model:open="open"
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
      :allow-non-contiguous-ranges="allowNonContiguousRanges"
      :maximum-days="maximumDays"
      :is-date-highlightable="isDateHighlightable"
      :fixed-date="fixedDate"
      @update:model-value="value = $event"
      @update:start-value="emit('start-change', $event)"
    >
      <DateRangePickerAnchor as-child>
        <div class="sy-date-control sy-date-control--picker" :data-disabled="disabled || undefined" :dir="dir">
          <DateRangePickerField
            v-slot="{ segments }"
            v-bind="controlAttrs()"
            class="sy-date-control__field"
            :aria-labelledby="label ? `${id}-label` : undefined"
            :aria-required="required"
          >
            <SDateInputGroup :segments="segments.start" position="start" :label="startLabel" :locale="locale" />
            <span class="sy-date-control__dash" aria-hidden="true">–</span>
            <SDateInputGroup :segments="segments.end" position="end" :label="endLabel" :locale="locale" />
          </DateRangePickerField>
          <DateRangePickerTrigger class="sy-field-action sy-calendar-trigger" :aria-label="triggerLabel">
            <slot name="trigger">{{ triggerText }}</slot>
          </DateRangePickerTrigger>
        </div>
      </DateRangePickerAnchor>
      <DateRangePickerContent
        class="sy-floating-panel sy-calendar-popup"
        :portal="{ disabled: !container, to: container ?? undefined }"
        :update-position-strategy="container ? 'always' : 'optimized'"
        :side="side ?? 'bottom'"
        :align="align ?? 'start'"
        :side-offset="6"
        :collision-padding="8"
        @escape-key-down.prevent="open = false"
      >
        <DateRangePickerCalendar v-slot="{ date, grid, weekDays, locale: calendarLocale }" class="sy-calendar">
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
            range
            @navigate="placeholder = $event"
          >
            <template v-if="$slots.indicator" #indicator="day"><slot name="indicator" v-bind="day" /></template>
          </SCalendarPanel>
        </DateRangePickerCalendar>
      </DateRangePickerContent>
    </DateRangePickerRoot>
    <input
      v-if="name || required"
      type="text"
      class="sy-visually-hidden"
      aria-hidden="true"
      tabindex="-1"
      :value="serialized"
      :name="name"
      :required="required"
      :disabled="disabled"
      @focus="focusStart"
    />
    <SDescription v-if="description" :id="hintId">{{ description }}</SDescription>
    <SFieldError v-if="error" :id="errorId">{{ error }}</SFieldError>
  </div>
</template>
