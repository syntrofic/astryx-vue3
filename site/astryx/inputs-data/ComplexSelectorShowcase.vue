<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SComplexSelector } from '../../../src'
const value = ref('Apple')
const fruits = ['Apple','Pear','Peach','Plum']
</script>
<template>
  <SComplexSelector v-model="value" label="Fruit blend" description="Choose a fruit for your blend." trigger-label="Choose a fruit">
    <template #default="{ commit, close }">
      <button v-for="fruit in fruits" :key="fruit" type="button" @click="commit(fruit); close()">{{ fruit }}</button>
    </template>
  </SComplexSelector>
</template>
