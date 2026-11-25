<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Section} from '@syntrofic/core/Section';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';

defineProps<{title: string; intro: string; decides?: string}>();
</script>

<template>
  <Section :padding="6" width="100%">
    <VStack :gap="5">
      <VStack :gap="2" class="motion-lab-page__intro">
        <HStack :gap="2" v-align="center" wrap="wrap"><Heading :level="1">{{ title }}</Heading><slot name="badges" /></HStack>
        <Text color="secondary">{{ intro }}</Text>
        <Text v-if="decides" type="supporting" color="secondary"><strong>Decide here: </strong>{{ decides }}</Text>
      </VStack>
      <slot />
    </VStack>
  </Section>
</template>

<style scoped>
.motion-lab-page__intro { max-inline-size: 78ch; }
</style>
