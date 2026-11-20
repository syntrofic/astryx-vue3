<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { CalendarDate, Time } from '@internationalized/date'
import { DateFieldRoot } from 'reka-ui'
import {
  SButton, SCalendar, SCalendarYearPicker, SDateField, SDateInputGroup, SDatePicker,
  SDateRangePicker, SForm, SInputOTP, SMotionText, SNumberField, SRangeCalendar,
  SSearchField, STimeField, SToggleButtonGroup,
} from '../src'
import type { CalendarDuration, DateRange, DateValue, TimeValue } from '../src'

defineProps<{ id: string }>()

const start = new CalendarDate(2026, 11, 18)
const end = new CalendarDate(2026, 11, 24)
const min = new CalendarDate(2024, 1, 1)
const max = new CalendarDate(2032, 12, 31)
const date = shallowRef<DateValue>(start)
const range = shallowRef<DateRange>({ start, end })
const time = shallowRef<TimeValue>(new Time(9, 30, 0))
const currentYear = shallowRef<DateValue>(start)
const month = shallowRef<DateValue>(start)
const code = ref('')
const amount = ref(120)
const query = ref('')
const result = ref('')
const showTwo = ref(false)
const calendarView = ref('month')
const arabic = ref(false)
const calendarExamples = new Set(['W.calendar', 'W.date-picker', 'W.date-range-picker', 'W.range-calendar'])
const views = [
  { value: 'month', label: '月' },
  { value: 'week', label: '两周' },
  { value: 'day', label: '单日' },
  { value: 'days', label: '五日' },
]
const durations: Record<string, CalendarDuration> = {
  week: { weeks: 2 }, day: { days: 1 }, days: { days: 5 },
}
const duration = computed(() => durations[calendarView.value])
const selectedRange = computed(() => range.value.start && range.value.end
  ? `${range.value.start.toString()} 至 ${range.value.end.toString()}`
  : range.value.start?.toString() ?? '选择起始日期')

const navigation = {
  previousMonth: '上个月', nextMonth: '下个月', previousWeek: '上一页周历', nextWeek: '下一页周历',
  previousDay: '上一页日期', nextDay: '下一页日期', chooseYear: '选择年份', previousYears: '更早年份', nextYears: '更晚年份',
}
const currency = { style: 'currency', currency: 'CNY', minimumFractionDigits: 2 } as const
function unavailable(day: DateValue) { return day.day === 22 }
function unavailableForRelease(day: DateValue, anchor?: DateValue) { return !!anchor && day.day === 22 }
function submit(_: SubmitEvent, data: FormData) {
  result.value = [...data].map(([, value]) => value).join(' · ')
}
</script>

<template>
  <div v-if="calendarExamples.has(id)" class="review__row">
    <SToggleButtonGroup
      :model-value="calendarView"
      :items="views"
      label="日历视图"
      @update:model-value="calendarView = $event ?? 'month'"
    />
    <SButton
      v-if="id === 'W.calendar'"
      size="sm"
      variant="ghost"
      :pressed="arabic"
      @click="arabic = !arabic"
    >阿拉伯语</SButton>
  </div>

  <SForm v-if="id === 'W.input-otp'" @submit="submit" @reset="result = ''">
    <SInputOTP
      v-model="code"
      name="code"
      label="邮箱验证码"
      description="输入或粘贴邮件里的 6 位数字。"
      :split-at="3"
      required
    />
    <div class="review__row">
      <SButton type="submit" size="sm">验证</SButton>
      <SButton type="reset" variant="ghost" size="sm">清空</SButton>
    </div>
    <SMotionText v-if="result" class="review__result" :value="result" motion="roll" announce />
  </SForm>

  <SForm v-else-if="id === 'W.number-field'" @submit="submit" @reset="result = ''">
    <SNumberField
      v-model="amount"
      name="amount"
      label="素材预算"
      description="每次增减 0.50 元。"
      :format-options="currency"
      locale="zh-CN"
      :min="100"
      :max="160"
      :step="0.5"
      decrease-label="减少预算"
      increase-label="增加预算"
      required
    />
    <div class="review__row">
      <SButton type="submit" size="sm">保存</SButton>
      <SButton type="reset" variant="ghost" size="sm">重置</SButton>
      <SMotionText class="review__result" :value="amount === undefined ? '—' : amount.toFixed(2)" motion="roll" />
    </div>
    <p v-if="result" class="review__result" aria-live="polite">已保存金额 {{ result }}</p>
  </SForm>

  <div v-else-if="id === 'W.search-field'" class="review__stack">
    <SSearchField
      v-model="query"
      label="搜索项目"
      placeholder="输入项目名称"
      clear-label="清除搜索"
      @search="result = $event"
      @clear="result = ''"
    />
    <p class="review__result" aria-live="polite">
      <SMotionText :value="result ? `正在查看「${result}」的结果` : '按 Enter 搜索'" />
    </p>
  </div>

  <div v-else-if="id === 'W.calendar'" class="review__stack">
    <SCalendar
      v-model="date"
      v-model:placeholder="month"
      label="项目日历"
      :locale="arabic ? 'ar-SA-u-ca-islamic-umalqura' : 'zh-CN'"
      :dir="arabic ? 'rtl' : 'ltr'"
      :visible-duration="duration"
      :min-value="min"
      :max-value="max"
      :week-starts-on="1"
      :is-date-unavailable="unavailable"
      :navigation-labels="navigation"
      :number-of-months="showTwo ? 2 : 1"
      year-picker
    >
      <template #indicator="{ date: day }"><span v-if="day.day === 20" data-sy-date-indicator /></template>
    </SCalendar>
    <SButton size="sm" variant="secondary" :pressed="showTwo" @click="showTwo = !showTwo">显示两个月</SButton>
    <SMotionText class="review__result" :value="date instanceof CalendarDate ? date.toString() : '选择日期'" motion="roll" announce />
  </div>

  <SForm v-else-if="id === 'W.date-field'" @submit="submit">
    <SDateField v-model="date" name="release" label="发布日期" description="可逐段编辑年、月、日。" locale="zh-CN" :min-value="min" :max-value="max" required />
    <div class="review__row">
      <SButton type="submit" size="sm">保存</SButton>
      <SButton type="reset" variant="ghost" size="sm" @click="result = ''">重置</SButton>
    </div>
    <p v-if="result" class="review__result" aria-live="polite">{{ result }}</p>
  </SForm>

  <SForm v-else-if="id === 'W.date-picker'" @submit="submit">
    <SDatePicker
      v-model="date"
      name="release"
      label="发布日期"
      locale="zh-CN"
      :visible-duration="duration"
      selection-alignment="start"
      trigger-text="日历"
      trigger-label="打开发布日期日历"
      :min-value="min"
      :max-value="max"
      :week-starts-on="1"
      :navigation-labels="navigation"
      year-picker
      required
    />
    <div class="review__row">
      <SButton type="submit" size="sm">保存日期</SButton>
      <SMotionText class="review__result" :value="date?.toString() ?? '选择日期'" motion="roll" />
    </div>
    <p v-if="result" class="review__result" aria-live="polite">{{ result }}</p>
  </SForm>

  <SForm v-else-if="id === 'W.date-range-picker'" @submit="submit" @reset="result = ''">
    <SDateRangePicker
      v-model="range"
      name="window"
      label="交付周期"
      locale="zh-CN"
      :visible-duration="duration"
      selection-alignment="start"
      trigger-text="日历"
      trigger-label="打开交付周期日历"
      start-label="开始日期"
      end-label="结束日期"
      :min-value="min"
      :max-value="max"
      :week-starts-on="1"
      :navigation-labels="navigation"
      :maximum-days="16"
      required
    />
    <div class="review__row">
      <SButton type="submit" size="sm">保存周期</SButton>
      <SButton type="button" size="sm" variant="ghost" @click="range = { start: undefined, end: undefined }; result = ''">清空周期</SButton>
      <SButton type="reset" size="sm" variant="ghost">重置</SButton>
    </div>
    <p v-if="result" class="review__result" aria-live="polite">{{ result }}</p>
  </SForm>

  <div v-else-if="id === 'W.range-calendar'" class="review__stack">
    <SRangeCalendar
      v-model="range"
      label="交付日期范围"
      locale="zh-CN"
      :visible-duration="duration"
      page-behavior="single"
      :min-value="min"
      :max-value="max"
      :week-starts-on="1"
      :navigation-labels="navigation"
      :maximum-days="16"
      :is-date-unavailable="unavailableForRelease"
      year-picker
    />
    <SMotionText class="review__result" :value="selectedRange" motion="roll" announce />
  </div>

  <SForm v-else-if="id === 'W.time-field'" @submit="submit" @reset="result = ''">
    <STimeField
      v-model="time"
      name="publishTime"
      label="上线时间"
      locale="zh-CN"
      :hour-cycle="24"
      granularity="second"
      :step="{ minute: 5 }"
      required
    />
    <div class="review__row">
      <SButton size="sm" type="submit">保存时间</SButton>
      <SButton size="sm" type="reset" variant="ghost">重置</SButton>
    </div>
    <p v-if="result" class="review__result" aria-live="polite"><SMotionText :value="result" motion="roll" /></p>
  </SForm>

  <SCalendarYearPicker
    v-else-if="id === 'W.export.calendar-year-picker'"
    v-model="currentYear"
    label="归档年份"
    previous-label="更早年份"
    next-label="更晚年份"
    locale="zh-CN"
    :min-value="min"
    :max-value="max"
    :years-per-page="12"
    prevent-deselect
  />

  <DateFieldRoot
    v-else
    v-slot="{ segments }"
    v-model="date"
    locale="zh-CN"
    aria-label="计划日期"
    class="sy-date-control"
  >
    <SDateInputGroup :segments="segments" locale="zh-CN" />
  </DateFieldRoot>
</template>
