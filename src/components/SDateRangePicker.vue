<script setup lang="ts">
import { computed, inject, useTemplateRef } from 'vue'
import {
  DateRangePickerRoot, DateRangePickerAnchor, DateRangePickerField, DateRangePickerTrigger,
  DateRangePickerContent, type DateValue, type DateRange,
} from 'reka-ui'
import { focusPeriodOnOpen, pickerCalendarOptions, type DatePickerOptions, type RangeDateMatcher, type RangeOptions } from '../internal/date-controls'
import { dialogContainer } from '../internal/dialog-container'
import { useTextControl, type TextControlProps } from '../internal/field'
import { onFormReset } from '../internal/form-reset'
import SRangeCalendar from './SRangeCalendar.vue'
import SDateInputGroup from './SDateInputGroup.vue'
import SLabel from './SLabel.vue'
import SDescription from './SDescription.vue'
import SFieldError from './SFieldError.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<TextControlProps & Omit<DatePickerOptions, 'isDateUnavailable'> & {
  name?: string
  startLabel?: string
  endLabel?: string
  isDateUnavailable?: RangeDateMatcher
} & RangeOptions>(), { triggerText: 'Calendar', triggerLabel: 'Choose date', fixedWeeks: true, closeOnSelect: true, startLabel: 'Start date', endLabel: 'End date', pagedNavigation: undefined })
const value = defineModel<DateRange>()
const emptyRange: DateRange = { start: undefined, end: undefined }
const placeholder = defineModel<DateValue>('placeholder')
const open = defineModel<boolean>('open', { default: false })
const initial = value.value
const container = inject(dialogContainer, null)
const root = useTemplateRef<HTMLDivElement>('field')
const { id, hintId, errorId, disabled, required, invalid, controlAttrs } = useTextControl(props, 'sy-range-picker')
const calendar = computed(() => pickerCalendarOptions(props, value.value?.start))
onFormReset(() => root.value?.querySelector('input') ?? null, () => { value.value = initial })

const emit = defineEmits<{ 'start-change': [date: DateValue | undefined] }>()
const serialized = computed(() => {
  const { start, end } = value.value ?? {}
  return start && end && start.compare(end) <= 0 ? `${start.toString()}/${end.toString()}` : ''
})
function focusStart() {
  root.value?.querySelector<HTMLElement>('.sy-date-control__field [role="spinbutton"]')?.focus()
}

function unavailable(date: DateValue) {
  const { start, end } = value.value ?? {}
  const anchor = props.fixedDate === 'end' ? end : props.fixedDate === 'start' || !end ? start : undefined
  return props.isDateUnavailable?.(date, anchor) ?? false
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
      :is-date-unavailable="unavailable"
      :close-on-select="closeOnSelect"
      :allow-non-contiguous-ranges="allowNonContiguousRanges"
      :maximum-days="maximumDays"
      @update:model-value="value = $event"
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
        @open-auto-focus="focusPeriodOnOpen"
        @escape-key-down.prevent="open = false"
      >
        <SRangeCalendar
          v-bind="calendar"
          v-model="value"
          v-model:placeholder="placeholder"
          :label="label"
          :disabled="disabled"
          :invalid="invalid"
          :allow-non-contiguous-ranges="allowNonContiguousRanges"
          :maximum-days="maximumDays"
          :is-date-highlightable="isDateHighlightable"
          :fixed-date="fixedDate"
          :is-date-unavailable="isDateUnavailable"
          @start-change="emit('start-change', $event)"
        >
          <template v-if="$slots.indicator" #indicator="day"><slot name="indicator" v-bind="day" /></template>
        </SRangeCalendar>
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
