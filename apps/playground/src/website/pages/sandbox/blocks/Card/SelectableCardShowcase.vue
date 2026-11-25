<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ref} from 'vue';
import {SelectableCard} from '@syntrofic/core/SelectableCard';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';

const plans = [
  {id: 'basic', name: 'Basic', price: '$9/mo', desc: 'For individuals'},
  {id: 'pro', name: 'Pro', price: '$29/mo', desc: 'For small teams'},
  {id: 'enterprise', name: 'Enterprise', price: '$99/mo', desc: 'For organizations'},
];
const selected = ref('pro');
</script>

<template>
  <HStack :gap="3">
    <SelectableCard v-for="plan in plans" :key="plan.id" :label="plan.name" :width="180"
      :is-selected="selected === plan.id" @change="selected = plan.id">
      <VStack :gap="1">
        <Heading :level="4">{{ plan.name }}</Heading>
        <Text type="large" weight="bold">{{ plan.price }}</Text>
        <Text type="supporting" color="secondary">{{ plan.desc }}</Text>
      </VStack>
    </SelectableCard>
  </HStack>
</template>
