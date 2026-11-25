<script setup lang="ts">
// Adapted from Astryx v0.7.17 Sandbox, © Meta Platforms, Inc. and affiliates (MIT).
import {ref} from 'vue';
import {VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TimeInput, type ISOTimeString} from '@syntrofic/core/TimeInput';
const value = ref<ISOTimeString | undefined>('11:58' as ISOTimeString);
</script>
<template>
  <VStack :gap="4" :padding="4">
    <VStack :gap="1">
      <Heading :level="1">Minute wheel loop</Heading>
      <Text color="secondary">Tap the field, then turn the minute wheel past :59 or back past :00.</Text>
    </VStack>
    <TimeInput label="Alarm" presentation="bottom-sheet" v-model:value="value" />
    <Text>Committed: {{ value ?? 'none' }}</Text>
    <VStack :gap="2">
      <Text v-for="row in 40" :key="row" color="secondary">Row {{ row }}</Text>
    </VStack>
  </VStack>
</template>
