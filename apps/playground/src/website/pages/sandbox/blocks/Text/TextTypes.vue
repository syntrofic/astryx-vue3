<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx CLI 0.7.17 (MIT).
import {Text} from '@syntrofic/core/Text';
import {Stack} from '@syntrofic/core/Stack';

const TYPES = [
  {
    type: 'body' as const,
    label: 'Body text',
    sample: 'Body text for paragraphs and general content',
  },
  {
    type: 'large' as const,
    label: 'Large text',
    sample: 'Large text for introductions and callouts',
  },
  {
    type: 'label' as const,
    label: 'Label text',
    sample: 'Label text for form fields and section titles',
  },
  {
    type: 'supporting' as const,
    label: 'Supporting text',
    sample: 'Supporting text for captions and metadata',
  },
  {
    type: 'code' as const,
    label: 'Code text',
    sample: 'const theme = defineTheme({})',
  },
  {
    type: 'body' as const,
    label: 'Strikethrough',
    sample: 'Body text with strikethrough decoration',
    hasStrikethrough: true,
  },
  {
    type: 'body' as const,
    label: 'Tabular numbers',
    sample: '1,234.56  78.90  100,000.00',
    hasTabularNumbers: true,
  },
];
</script>

<template>
  <Stack direction="vertical" :gap="3">
    <Stack v-for="{type, label, sample, hasStrikethrough, hasTabularNumbers} in TYPES" :key="label"
      direction="vertical" :gap="0">
      <Text type="supporting" color="secondary">
        {{ label }}
      </Text>
      <Text :type="type" display="block" :has-strikethrough="hasStrikethrough"
        :has-tabular-numbers="hasTabularNumbers">
        {{ sample }}
      </Text>
    </Stack>
  </Stack>
</template>
