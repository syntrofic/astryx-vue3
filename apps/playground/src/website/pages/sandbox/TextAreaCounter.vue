<script setup lang="ts">
// Adapted from Astryx v0.7.17 Sandbox, © Meta Platforms, Inc. and affiliates (MIT).
import {computed, ref, useId} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {Divider} from '@syntrofic/core/Divider';
import {FieldStatus} from '@syntrofic/core/FieldStatus';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {TextArea} from '@syntrofic/core/TextArea';

const variants = [
  {id: 'below-right', title: 'Below · right (current default)', note: 'The native counter sits between the input and its status message.'},
  {id: 'below-left', title: 'Below · left', note: 'The status message renders first and the counter sits below it.'},
  {id: 'label-inline', title: 'Top · inline with label', note: 'The counter shares the label row and leaves the status message below the field.'},
  {id: 'inside-bottom-right', title: 'Inside · bottom-right overlay', note: 'A counter over the input reserves space beside the resize handle.'},
  {id: 'beside-handle', title: 'Inside · inline with the drag handle', note: 'A footer strip places the count at the content-text inset.'},
  {id: 'footer-split', title: 'Below · split footer (message + counter)', note: 'The message can wrap beside the counter on the same row.'},
];
const descriptions = {
  warning: 'This description is visible to everyone on the team.',
  error: 'Description is required before you can publish.',
  success: 'Looks good — this reads clearly.',
};
const statuses = ['none', 'warning', 'error', 'success'] as const;
const sample = 'Sharing a quick note with the team about the latest changes and what to expect in the next release, plus a couple of open questions. ';
const makeText = (size: number) => sample.repeat(Math.ceil(size / sample.length)).slice(0, size);
const value = ref(makeText(64));
const limit = ref(100);
const statusType = ref<(typeof statuses)[number]>('error');
const status = computed(() => statusType.value === 'none' ? undefined :
  {type: statusType.value, message: descriptions[statusType.value]});
const over = computed(() => value.value.length - limit.value);
const ids = useId();
const inside = (id: string) => id === 'inside-bottom-right' || id === 'beside-handle';
const outsideStatus = (id: string) => inside(id) || id === 'footer-split';
</script>

<template>
  <VStack :gap="6">
    <VStack :gap="2">
      <Heading :level="1">TextArea Counter Position</Heading>
      <Text color="secondary">All fields share one value and limit. Type in any field or use the controls to compare counter positions.</Text>
    </VStack>
    <Card>
      <VStack :gap="3">
        <Text type="label" display="block">Controls</Text>
        <HStack :gap="2" wrap="wrap" v-align="center">
          <Text type="supporting" color="secondary">Max length</Text>
          <Button v-for="max in [50, 100, 200]" :key="max" :label="String(max)" size="sm" :aria-pressed="max === limit"
            :variant="max === limit ? 'primary' : 'ghost'" @click="limit = max" />
        </HStack>
        <HStack :gap="2" wrap="wrap">
          <Button label="Clear" size="sm" variant="secondary" @click="value = ''" />
          <Button label="Near limit" size="sm" variant="secondary" @click="value = makeText(Math.round(limit * 0.9))" />
          <Button label="Over limit" size="sm" variant="secondary" @click="value = makeText(limit + 18)" />
        </HStack>
        <HStack :gap="2" wrap="wrap" v-align="center">
          <Text type="supporting" color="secondary">Status message</Text>
          <Button v-for="type in statuses" :key="type" :label="type[0]!.toUpperCase() + type.slice(1)"
            size="sm" :aria-pressed="type === statusType" :variant="type === statusType ? 'primary' : 'ghost'" @click="statusType = type" />
        </HStack>
        <Text type="supporting" :color="over > 0 ? 'error' : 'secondary'">
          {{ value.length }}/{{ limit }} characters<template v-if="over > 0"> · {{ over }} over limit</template>
        </Text>
      </VStack>
    </Card>
    <div class="counter-grid">
      <Card v-for="variant in variants" :key="variant.id">
        <VStack :gap="3">
          <Heading :level="3">{{ variant.title }}</Heading>
          <div v-if="variant.id === 'label-inline'" class="counter-row">
            <Text type="label" aria-hidden="true">Description</Text>
            <Text :id="`${ids}-${variant.id}`" type="supporting" :color="over > 0 ? 'error' : 'secondary'">{{ value.length }}/{{ limit }}</Text>
          </div>
          <div :class="{'counter-inside': inside(variant.id)}">
            <TextArea v-model:value="value" label="Description" :rows="3" width="100%"
              :placeholder="'Write a description...'" :is-label-hidden="variant.id === 'label-inline'"
              :aria-describedby="variant.id === 'below-right' ? undefined : `${ids}-${variant.id}`"
              :max-length="variant.id === 'below-right' ? limit : undefined"
              :status="status && outsideStatus(variant.id) ? {type: status.type} : status" />
            <Text v-if="inside(variant.id)" :id="`${ids}-${variant.id}`"
              class="counter-overlay" :class="{'counter-overlay--band': variant.id === 'beside-handle'}"
              type="supporting" :color="over > 0 ? 'error' : 'secondary'">{{ value.length }}/{{ limit }}</Text>
          </div>
          <Text v-if="variant.id === 'below-left'" :id="`${ids}-${variant.id}`"
            type="supporting" :color="over > 0 ? 'error' : 'secondary'">{{ value.length }}/{{ limit }}</Text>
          <FieldStatus v-if="inside(variant.id) && status" :type="status.type" :message="status.message" variant="detached" />
          <div v-if="variant.id === 'footer-split'" class="counter-row">
            <FieldStatus v-if="status" :type="status.type" :message="status.message" variant="detached" />
            <Text v-else type="supporting" color="secondary">Markdown supported</Text>
            <Text :id="`${ids}-${variant.id}`" type="supporting" :color="over > 0 ? 'error' : 'secondary'">{{ value.length }}/{{ limit }}</Text>
          </div>
          <Divider />
          <Text type="supporting" color="secondary">{{ variant.note }}</Text>
        </VStack>
      </Card>
    </div>
  </VStack>
</template>

<style scoped>
.counter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr));
  gap: var(--spacing-4);
}
.counter-row { display: flex; justify-content: space-between; align-items: start; gap: var(--spacing-2); }
.counter-row > :last-child { flex-shrink: 0; }
.counter-inside { position: relative; }
.counter-inside :deep(textarea) { padding-block-end: var(--spacing-4); }
.counter-overlay {
  position: absolute;
  inset-inline-end: var(--spacing-4);
  inset-block-end: var(--spacing-1);
  pointer-events: none;
  background: var(--color-background-surface);
}
.counter-overlay--band {
  inset-inline-start: var(--spacing-2);
  inset-inline-end: var(--spacing-4);
}
</style>
