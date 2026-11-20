import type { DateValue, SegmentPart } from 'reka-ui'

export interface DateFormatOptions {
  locale?: string
  dir?: 'ltr' | 'rtl'
  hourCycle?: 12 | 24
  step?: { year?: number; month?: number; day?: number; hour?: number; minute?: number; second?: number }
  stepSnapping?: boolean
  hideTimeZone?: boolean
  readonly?: boolean
}

export interface DateFieldOptions extends DateFormatOptions {
  minValue?: DateValue
  maxValue?: DateValue
  defaultPlaceholder?: DateValue
  granularity?: 'day' | 'hour' | 'minute' | 'second'
  isDateUnavailable?: (date: DateValue) => boolean
}

export interface CalendarOptions {
  locale?: string
  dir?: 'ltr' | 'rtl'
  minValue?: DateValue
  maxValue?: DateValue
  defaultPlaceholder?: DateValue
  fixedWeeks?: boolean
  numberOfMonths?: number
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6
  weekdayFormat?: 'narrow' | 'short' | 'long'
  pagedNavigation?: boolean
  preventDeselect?: boolean
  disabled?: boolean
  readonly?: boolean
  initialFocus?: boolean
  isDateDisabled?: (date: DateValue) => boolean
  isDateUnavailable?: (date: DateValue) => boolean
  disableDaysOutsideCurrentView?: boolean
  nextPage?: (date: DateValue) => DateValue
  prevPage?: (date: DateValue) => DateValue
}

export interface RangeOptions {
  allowNonContiguousRanges?: boolean
  maximumDays?: number
  isDateHighlightable?: (date: DateValue) => boolean
  fixedDate?: 'start' | 'end'
}

export interface CalendarLabels {
  previousMonth?: string
  nextMonth?: string
  chooseYear?: string
  previousYears?: string
  nextYears?: string
}

export interface CalendarPresentation {
  label?: string
  yearPicker?: boolean
  navigationLabels?: CalendarLabels
}

export interface DateInputSegment {
  part: SegmentPart
  value: string
}

export interface CalendarMonth {
  value: DateValue
  rows: DateValue[][]
}

export interface DatePickerOptions extends Omit<DateFieldOptions, 'stepSnapping'> {
  triggerText?: string
  triggerLabel?: string
  yearPicker?: boolean
  navigationLabels?: CalendarLabels
  closeOnSelect?: boolean
  preventDeselect?: boolean
  weekStartsOn?: CalendarOptions['weekStartsOn']
  weekdayFormat?: CalendarOptions['weekdayFormat']
  fixedWeeks?: boolean
  numberOfMonths?: number
  pagedNavigation?: boolean
  isDateDisabled?: (date: DateValue) => boolean
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
}
