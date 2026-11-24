<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, defineComponent, h, ref, watchEffect } from 'vue'
import {
  frFR, parseCalendarDate, SCalendar, SDateField, SInternationalizationProvider, SPagination, SSegment,
  SSelect, SStack, SText, useDirection,
} from '../../../src'

const props = defineProps<{ example: string }>()
const region = ref<string>()
const currency = ref<string>()
const locale = ref('en')
const direction = ref<'ltr' | 'rtl'>('ltr')
const calendar = ref('japanese')
const date = ref<import('reka-ui').DateValue | undefined>(parseCalendarDate('2026-10-30'))
const page = ref(3)
const regions = [{ value: 'americas', label: 'Americas' }, { value: 'emea', label: 'EMEA' }, { value: 'apac', label: 'APAC' }]
const currencies = [{ value: 'usd', label: 'US dollar' }, { value: 'eur', label: 'Euro' }, { value: 'jpy', label: 'Japanese yen' }]
const displayedDirection = computed(() => props.example === 'useDirectionHookUsage' && locale.value === 'ar' ? 'rtl' : direction.value)
const calendarValue = computed({
  get: () => date.value,
  set: value => { date.value = Array.isArray(value) ? value[0] : value },
})
const options = {
  locales: [{ value: 'en', label: 'EN' }, { value: 'fr-FR', label: 'FR' }],
  direction: [{ value: 'ltr', label: 'LTR' }, { value: 'rtl', label: 'RTL' }],
  calendar: [{ value: 'gregory', label: 'Gregorian' }, { value: 'japanese', label: 'Japanese' }, { value: 'buddhist', label: 'Buddhist' }],
  sparkline: [{ value: 'en', label: 'English (LTR)' }, { value: 'ar', label: 'العربية (RTL)' }],
}
const Sparkline = defineComponent({
  setup() {
    const readingDirection = useDirection()
    const canvas = ref<HTMLCanvasElement>()
    const points = [10, 25, 18, 40, 32, 60, 48, 75]
    watchEffect(() => {
      const element = canvas.value
      const rtl = readingDirection.value === 'rtl'
      const context = element?.getContext('2d')
      if (!element || !context) return
      const { width, height } = element
      context.clearRect(0, 0, width, height)
      context.beginPath()
      context.lineWidth = 2
      context.strokeStyle = '#0064e0'
      points.forEach((point, index) => {
        const offset = width * index / (points.length - 1)
        const x = rtl ? width - offset : offset
        const y = height - (point - 10) / 65 * (height - 10) - 5
        if (!index) context.moveTo(x, y)
        else context.lineTo(x, y)
      })
      context.stroke()
      context.beginPath()
      context.arc(rtl ? 0 : width, 5, 4, 0, Math.PI * 2)
      context.fillStyle = '#0064e0'
      context.fill()
    })
    return () => h('canvas', { ref: canvas, width: 200, height: 60, role: 'img', 'aria-label': 'Direction-aware sparkline',
      style: { border: '1px solid var(--sy-border)', borderRadius: '4px' }, 'data-direction': readingDirection.value })
  },
})
</script>

<template>
  <SInternationalizationProvider :locale="locale" :dir="displayedDirection" :calendar="example === 'InternationalizationProvider04Calendar' ? calendar : undefined"
    :messages="{ 'fr-FR': frFR }" :overrides="example === 'InternationalizationProvider02Overrides' ? { en: { 'select.placeholder': 'Choose...' } } : undefined"
    as="div">
    <SStack v-if="example === 'InternationalizationProvider01ShippedLocale'" direction="vertical" align="center" :gap="16">
      <SSegment :model-value="locale" :items="options.locales" label="Language" size="sm" @update:model-value="locale = $event ?? 'en'" />
      <SSelect v-model="region" class="locale-field" label="Billing region" :options="regions" clearable />
    </SStack>
    <SStack v-else-if="example === 'InternationalizationProvider02Overrides'" direction="vertical" :gap="16">
      <SSelect v-model="region" class="locale-field" label="Billing region" :options="regions" clearable />
      <SSelect v-model="currency" class="locale-field" label="Currency" placeholder="Pick a currency" :options="currencies" clearable />
    </SStack>
    <SStack v-else-if="example === 'InternationalizationProvider03RtlDirection'" direction="vertical" align="center" :gap="16" width="100%" :dir="displayedDirection">
      <SSegment :model-value="direction" :items="options.direction" label="Direction" size="sm" @update:model-value="direction = $event === 'rtl' ? 'rtl' : 'ltr'" />
      <SPagination v-model="page" :total-items="200" :page-size="10" variant="pages" />
    </SStack>
    <SStack v-else-if="example === 'InternationalizationProvider04Calendar'" direction="vertical" align="center" :gap="16">
      <SSegment :model-value="calendar" :items="options.calendar" label="Calendar" size="sm" @update:model-value="calendar = $event ?? 'gregory'" />
      <SDateField v-model="date" class="locale-field" label="Start date" />
      <SCalendar v-model="calendarValue" />
      <SText type="supporting">{{ date ? 'Value: ' + date.toString() : 'No date' }}</SText>
    </SStack>
    <SStack v-else direction="vertical" align="center" :gap="16" width="100%" :dir="displayedDirection">
      <SSegment :model-value="locale" :items="options.sparkline" label="Locale" size="sm" @update:model-value="locale = $event ?? 'en'" />
      <Sparkline />
    </SStack>
  </SInternationalizationProvider>
</template>

<style scoped>
.locale-field { width: min(100%, 300px); }
</style>
