<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {HStack, SegmentedControl, SegmentedControlItem, Text, VStack, useCalendarDays} from '@syntrofic/core';
import CalendarHookTable from './CalendarHookTable.vue';

const weekStartsOn = ref<0 | 1>(0);
const {weeks, dayNames} = useCalendarDays(() => ({
  year: 2026, month: 12, weekStartsOn: weekStartsOn.value, hasVariableRowCount: true,
}));
</script>

<template>
  <VStack :gap="3">
    <HStack :gap="2" v-align="center">
      <Text type="body">Week starts on</Text>
      <SegmentedControl label="Week starts on" :value="String(weekStartsOn)" size="sm"
        @update:value="weekStartsOn = $event === '1' ? 1 : 0">
        <SegmentedControlItem value="0" label="Sunday" />
        <SegmentedControlItem value="1" label="Monday" />
      </SegmentedControl>
    </HStack>
    <CalendarHookTable caption="December 2026" :weeks="weeks" :day-names="dayNames" :week-starts-on="weekStartsOn" />
  </VStack>
</template>
