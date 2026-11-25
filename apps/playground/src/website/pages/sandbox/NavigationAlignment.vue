<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Divider} from '@syntrofic/core/Divider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TopNav, TopNavHeading, TopNavItem} from '@syntrofic/core/TopNav';

const options = [{value: 'start', label: 'Left'}, {value: 'center', label: 'Center'}, {value: 'end', label: 'Right'}] as const;
const alignment = ref<(typeof options)[number]['value']>('start');
const previews = computed(() => [
  {id: 'preview', value: alignment.value}, ...options.map(option => ({id: option.value, value: option.value})),
]);
const href = '#/sandbox/pages/navigation';
</script>

<template>
  <VStack :gap="6" max-width="960px">
    <VStack :gap="2">
      <Heading :level="1">Navigation Alignment</Heading>
      <Text type="body" color="secondary">Explore how nav items can be positioned left, center, or right using TopNav's slot-based API.</Text>
    </VStack>
    <HStack :gap="3" v-align="center" wrap="wrap">
      <Text weight="bold">Alignment:</Text>
      <Button v-for="option in options" :key="option.value" :label="option.label" size="sm"
        :variant="alignment === option.value ? 'primary' : 'secondary'" :aria-pressed="alignment === option.value"
        @click="alignment = option.value" />
    </HStack>
    <template v-for="preview in previews" :key="preview.id">
      <Divider v-if="preview.id === 'preview' || preview.id === 'start'" />
      <Heading v-if="preview.id === 'preview'" :level="2">Preview</Heading>
      <Heading v-if="preview.id === 'start'" :level="2">All Alignments</Heading>
      <VStack :gap="2">
        <Text v-if="preview.id !== 'preview'" type="supporting" weight="bold">
          {{ options.find(option => option.value === preview.value)?.label }}-aligned ({{ preview.value }}Content)
        </Text>
        <TopNav class="navigation-preview" :label="`${preview.value}-aligned navigation`">
          <template #heading><TopNavHeading heading="My App" /></template>
          <template #[`${preview.value}Content`]>
            <TopNavItem v-for="label in ['Home', 'Products', 'About']" :key="label" :label="label"
              :href="href" :is-selected="label === 'Home'" />
          </template>
        </TopNav>
      </VStack>
    </template>
  </VStack>
</template>

<style scoped>
.navigation-preview {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-container);
}
</style>
