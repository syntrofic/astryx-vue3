<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {Text, type CalendarDay} from '@syntrofic/core';

defineProps<{weeks: CalendarDay[][]; dayNames: string[]; caption?: string; weekStartsOn?: number}>();
</script>

<template>
  <table style="table-layout: fixed; width: 280px">
    <caption v-if="caption"><Text type="body" weight="bold">{{ caption }}</Text></caption>
    <thead>
      <tr>
        <th v-for="(name, index) in dayNames" :key="((weekStartsOn ?? 0) + index) % 7" scope="col">
          <Text type="supporting" color="secondary">{{ name }}</Text>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="week in weeks" :key="week[0]?.iso">
        <td v-for="day in week" :key="day.iso" align="center">
          <slot :day="day">
            <Text type="body" :color="day.isOutside ? 'secondary' : 'primary'">{{ day.dayNumber }}</Text>
          </slot>
        </td>
      </tr>
    </tbody>
  </table>
</template>
