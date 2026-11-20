<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { toCalendarDate } from '@internationalized/date'
import {
  CalendarCell, CalendarCellTrigger, CalendarGrid, CalendarGridBody, CalendarGridHead,
  CalendarGridRow, CalendarHeadCell, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrev,
  RangeCalendarCell, RangeCalendarCellTrigger, RangeCalendarGrid, RangeCalendarGridBody,
  RangeCalendarGridHead, RangeCalendarGridRow, RangeCalendarHeadCell, RangeCalendarHeader,
  RangeCalendarHeading, RangeCalendarNext, RangeCalendarPrev, type DateValue,
} from 'reka-ui'
import type { CalendarLabels, CalendarMonth } from './date-controls'
import SCalendarYearPicker from '../components/SCalendarYearPicker.vue'
import SMotionText from '../components/SMotionText.vue'

const props = defineProps<{
  date: DateValue
  grid: CalendarMonth[]
  weekDays: string[]
  locale: string
  dir?: 'ltr' | 'rtl'
  range?: boolean
  yearPicker?: boolean
  disabled?: boolean
  minValue?: DateValue
  maxValue?: DateValue
  navigationLabels?: CalendarLabels
}>()
const emit = defineEmits<{ navigate: [date: DateValue] }>()
defineSlots<{ indicator?: (props: { date: DateValue; selected?: boolean }) => unknown }>()

const dayParts = {
  header: CalendarHeader, heading: CalendarHeading, previous: CalendarPrev, next: CalendarNext,
  grid: CalendarGrid, head: CalendarGridHead, headCell: CalendarHeadCell, body: CalendarGridBody,
  row: CalendarGridRow, cell: CalendarCell, trigger: CalendarCellTrigger,
}
const rangeParts = {
  header: RangeCalendarHeader, heading: RangeCalendarHeading, previous: RangeCalendarPrev, next: RangeCalendarNext,
  grid: RangeCalendarGrid, head: RangeCalendarGridHead, headCell: RangeCalendarHeadCell, body: RangeCalendarGridBody,
  row: RangeCalendarGridRow, cell: RangeCalendarCell, trigger: RangeCalendarCellTrigger,
}
const parts = computed(() => props.range ? rangeParts : dayParts)
const yearOpen = ref(false)
const yearButton = useTemplateRef<HTMLButtonElement>('yearButton')
const monthFormat = computed(() => new Intl.DateTimeFormat(props.locale, {
  calendar: props.date.calendar.identifier, month: 'long', year: 'numeric', timeZone: 'UTC',
}))

function closeYears() {
  yearOpen.value = false
  void nextTick(() => yearButton.value?.focus())
}

function dismissYears(event: KeyboardEvent) {
  if (!yearOpen.value) return
  event.preventDefault()
  event.stopPropagation()
  closeYears()
}

function jump(year: DateValue | DateValue[] | undefined) {
  if (!year || Array.isArray(year)) return
  const date = props.date.set({ year: year.year, era: year.era })
  if (props.minValue && date.compare(props.minValue) < 0) emit('navigate', props.minValue)
  else if (props.maxValue && date.compare(props.maxValue) > 0) emit('navigate', props.maxValue)
  else emit('navigate', date)
  closeYears()
}
</script>

<template>
  <component :is="parts.header" class="sy-calendar__header">
    <component
      :is="parts.previous"
      class="sy-field-action sy-calendar__previous"
      :aria-hidden="yearOpen || undefined"
      :inert="yearOpen"
      :aria-label="navigationLabels?.previousMonth ?? 'Previous month'"
    >‹</component>
    <component :is="parts.heading" v-slot="{ headingValue }" class="sy-calendar__title">
      <button
        v-if="yearPicker"
        ref="yearButton"
        type="button"
        class="sy-calendar__heading-button"
        :aria-label="navigationLabels?.chooseYear ?? 'Choose year'"
        :aria-expanded="yearOpen"
        :disabled="disabled"
        @click="yearOpen = !yearOpen"
        @keydown.escape="dismissYears"
      ><SMotionText :value="headingValue" motion="roll" /></button>
      <SMotionText v-else :value="headingValue" motion="roll" />
    </component>
    <component
      :is="parts.next"
      class="sy-field-action sy-calendar__next"
      :aria-hidden="yearOpen || undefined"
      :inert="yearOpen"
      :aria-label="navigationLabels?.nextMonth ?? 'Next month'"
    >›</component>
  </component>
  <div class="sy-calendar__stack">
    <div
      class="sy-calendar__months"
      :inert="yearOpen"
      :aria-hidden="yearOpen || undefined"
      :style="{ '--sy-calendar-months': grid.length }"
    >
      <div v-for="(month, index) in grid" :key="index" class="sy-calendar__month">
        <div v-if="grid.length > 1" class="sy-calendar__month-label">
          <SMotionText :value="monthFormat.format(toCalendarDate(month.value).toDate('UTC'))" motion="roll" />
        </div>
        <component :is="parts.grid" class="sy-calendar__grid">
          <component :is="parts.head">
            <component :is="parts.row">
              <component
                :is="parts.headCell"
                v-for="(weekday, weekdayIndex) in weekDays"
                :key="weekdayIndex"
                class="sy-calendar__weekday"
              >{{ weekday }}</component>
            </component>
          </component>
          <component :is="parts.body">
            <component :is="parts.row" v-for="(week, weekIndex) in month.rows" :key="weekIndex">
              <component
                :is="parts.cell"
                v-for="day in week"
                :key="day.toString()"
                :date="day"
                class="sy-calendar__cell"
              >
                <component
                  :is="parts.trigger"
                  v-slot="{ dayValue, selected }"
                  :day="day"
                  :month="month.value"
                  class="sy-calendar__day"
                >
                  {{ dayValue }}
                  <slot name="indicator" :date="day" :selected="selected" />
                </component>
              </component>
            </component>
          </component>
        </component>
      </div>
    </div>
    <Transition name="sy-calendar-years">
      <div v-if="yearOpen" class="sy-calendar__years" @keydown.escape.stop.prevent="closeYears">
        <SCalendarYearPicker
          :model-value="date"
          :default-placeholder="date"
          :label="navigationLabels?.chooseYear ?? 'Choose year'"
          :previous-label="navigationLabels?.previousYears"
          :next-label="navigationLabels?.nextYears"
          :min-value="minValue"
          :max-value="maxValue"
          :years-per-page="16"
          :locale="locale"
          :dir="dir"
          initial-focus
          prevent-deselect
          @update:model-value="jump"
        />
      </div>
    </Transition>
  </div>
</template>
