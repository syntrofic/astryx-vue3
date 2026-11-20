<script setup lang="ts">
import { RangeCalendarRoot, type DateValue, type DateRange } from 'reka-ui'
import type { CalendarOptions, CalendarPresentation, RangeOptions } from '../internal/date-controls'
import SCalendarPanel from '../internal/SCalendarPanel.vue'

withDefaults(defineProps<CalendarOptions & CalendarPresentation & RangeOptions>(), { fixedWeeks: true })
const value = defineModel<DateRange>()
const placeholder = defineModel<DateValue>('placeholder')
const emit = defineEmits<{ 'start-change': [date: DateValue | undefined]; 'valid-change': [range: DateRange] }>()
</script>

<template>
  <RangeCalendarRoot
    v-slot="{ date, grid, weekDays, locale: calendarLocale }"
    v-model="value"
    v-model:placeholder="placeholder"
    class="sy-calendar"
    role="group"
    :calendar-label="label"
    :disabled="disabled"
    :readonly="readonly"
    :locale="locale"
    :dir="dir"
    :min-value="minValue"
    :max-value="maxValue"
    :default-placeholder="defaultPlaceholder"
    :fixed-weeks="fixedWeeks"
    :number-of-months="numberOfMonths"
    :week-starts-on="weekStartsOn"
    :weekday-format="weekdayFormat"
    :paged-navigation="pagedNavigation"
    :prevent-deselect="preventDeselect"
    :initial-focus="initialFocus"
    :is-date-disabled="isDateDisabled"
    :is-date-unavailable="isDateUnavailable"
    :disable-days-outside-current-view="disableDaysOutsideCurrentView"
    :next-page="nextPage"
    :prev-page="prevPage"
    :allow-non-contiguous-ranges="allowNonContiguousRanges"
    :maximum-days="maximumDays"
    :is-date-highlightable="isDateHighlightable"
    :fixed-date="fixedDate"
    @update:start-value="emit('start-change', $event)"
    @update:valid-model-value="emit('valid-change', $event)"
  >
    <SCalendarPanel
      :date="date"
      :grid="grid"
      :week-days="weekDays"
      :locale="calendarLocale"
      :dir="dir"
      :disabled="disabled"
      :min-value="minValue"
      :max-value="maxValue"
      :year-picker="yearPicker"
      :navigation-labels="navigationLabels"
      range
      @navigate="placeholder = $event"
    >
      <template v-if="$slots.indicator" #indicator="day"><slot name="indicator" v-bind="day" /></template>
    </SCalendarPanel>
  </RangeCalendarRoot>
</template>
