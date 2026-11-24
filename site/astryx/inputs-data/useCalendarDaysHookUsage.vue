<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { useCalendarDays } from '../../../src'
const { weeks, dayNames, totalCells } = useCalendarDays({ year: 2026, month: 4, weekStartsOn: 1, weekdayFormat: 'short' })
</script>
<template><section><p>{{totalCells}} calendar cells</p><div class="days"><span v-for="day in dayNames" :key="day">{{day}}</span><template v-for="(week,i) in weeks" :key="i"><span v-for="day in week" :key="day.iso" :data-outside="day.isOutside || undefined">{{day.dayNumber}}</span></template></div></section></template>
<style scoped>.days{display:grid;grid-template-columns:repeat(7,minmax(2rem,1fr));gap:.25rem}.days span{text-align:center;padding:.3rem}.days [data-outside]{opacity:.45}</style>
