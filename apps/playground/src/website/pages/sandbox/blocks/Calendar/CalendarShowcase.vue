<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->

<script setup lang="ts">
import {ref} from 'vue';
import {Calendar, type ISODateString, type DateRange} from '@syntrofic/core';

const value = ref<ISODateString | undefined>('2026-04-15');
function change(next: ISODateString | DateRange) {
  if (typeof next === "string") value.value = next;
}
</script>

<template>
  <Calendar mode="single" :value="value" @change="change" />
</template>
