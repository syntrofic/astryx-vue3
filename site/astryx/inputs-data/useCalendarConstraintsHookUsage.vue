<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { useCalendarConstraints } from '../../../src'
const { isDateDisabled } = useCalendarConstraints({ min: '2026-04-01', max: '2026-04-30', dateConstraints: [date => date.getUTCDay() !== 0 && date.getUTCDay() !== 6] })
const sampleDays = ['2026-04-10','2026-04-11','2026-03-31']
</script>
<template><section><h3>Available dates</h3><ul><li v-for="day in sampleDays" :key="day">{{day}} — {{isDateDisabled(day) ? 'Unavailable' : 'Available'}}</li></ul></section></template>
