<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Heading, Text} from '@syntrofic/core/Text';
import type {PaletteGenerationResult} from './generator';
import type {ThemeReference} from './themeCorpus';
import PaletteThemeFamilyComparison from './PaletteThemeFamilyComparison.vue';

defineProps<{
  theme: ThemeReference;
  results: readonly PaletteGenerationResult[];
}>();
</script>

<template>
  <VStack :gap="5" class="comparison">
    <VStack :gap="1">
      <HStack v-align="center" class="comparison-heading">
        <Heading :level="3">{{ theme.name }} theme comparison</Heading>
        <Text type="supporting" color="secondary">
          {{ theme.referenceKind === 'stored' ? 'stored reference ramps' : 'legacy generated reference' }}
        </Text>
      </HStack>
      <Text type="supporting" color="secondary">
        {{ theme.description }} Shared black and white endpoints are omitted from the display but remain in exported data.
      </Text>
      <Text
        v-if="theme.families.some(family => family.sharedAcrossModes)"
        type="supporting"
        class="comparison-warning">
        This package publishes one mode-agnostic ramp. Repeating it beside both candidates does not mean its dark-mode palette was reviewed independently.
      </Text>
    </VStack>
    <PaletteThemeFamilyComparison
      v-for="family in theme.families"
      :key="family.id"
      :reference="family"
      :results="results" />
  </VStack>
</template>

<style scoped>
.comparison {
  padding: 16px;
  border: 1px solid var(--color-border, #ddd);
  border-radius: 12px;
  background-color: var(--color-background-card, #fff);
}
.comparison-heading {
  justify-content: space-between;
}
.comparison-warning {
  color: var(--color-text-yellow, #7a5700);
}
</style>
