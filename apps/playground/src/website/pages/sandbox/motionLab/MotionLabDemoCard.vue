<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';

defineProps<{title: string; question?: string}>();
</script>

<template>
  <Card :padding="0" style="width: 100%">
    <VStack :gap="0">
      <HStack :gap="2" v-align="center" justify="between" style="padding: 12px 14px">
        <VStack :gap="0.5" style="flex-grow: 1; min-width: 0">
          <HStack :gap="1" v-align="center">
            <Heading :level="3">{{ title }}</Heading>
            <slot name="badges" />
          </HStack>
          <Text v-if="question != null" type="supporting" color="secondary">{{ question }}</Text>
        </VStack>
        <HStack v-if="$slots.actions" :gap="1"><slot name="actions" /></HStack>
      </HStack>
      <Divider is-full-bleed />
      <slot />
      <template v-if="$slots.controls">
        <Divider is-full-bleed />
        <VStack :gap="2" style="padding: 14px"><slot name="controls" /></VStack>
      </template>
    </VStack>
  </Card>
</template>
