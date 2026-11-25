<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {Card} from '@syntrofic/core/Card';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';

const variants = [
  {variant: 'default', label: 'General', note: '4 tasks due today'},
  {variant: 'muted', label: 'Archived', note: 'No activity in 30 days'},
  {variant: 'blue', label: 'Engineering', note: '12 open issues'},
  {variant: 'green', label: 'Marketing', note: '3 campaigns active'},
  {variant: 'orange', label: 'Urgent', note: '2 items need review'},
  {variant: 'purple', label: 'Design', note: '5 drafts in progress'},
] as const;
</script>

<template>
  <HStack :gap="3" wrap="wrap">
    <Card v-for="{variant, label, note} in variants" :key="variant" :variant="variant" :width="160">
      <VStack :gap="1">
        <Text type="body" weight="bold">{{ label }}</Text>
        <Text type="supporting" color="secondary">{{ note }}</Text>
      </VStack>
    </Card>
  </HStack>
</template>
