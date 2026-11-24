<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { useCalendarNavigation } from '../../../src'
const { monthYearLabel, visibleCalendarMonths, navigateMonth } = useCalendarNavigation({ initialValue: '2026-04-15', numberOfMonths: 2 })
</script>
<template><section><h3>{{monthYearLabel}}</h3><p>{{visibleCalendarMonths.map(({year,month})=>`${year}-${String(month).padStart(2,'0')}`).join(' · ')}}</p><button type="button" @click="navigateMonth(-1)">Previous month</button><button type="button" @click="navigateMonth(1)">Next month</button></section></template>
