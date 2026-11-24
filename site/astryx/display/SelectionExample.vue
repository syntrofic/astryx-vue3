<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, ref } from 'vue'
import { SBreadcrumbItem, SBreadcrumbs, SGrid, SHeading, SProgressBar, SSelectableCard, SStack, SText } from '../../../src'
import type { CardVariant } from '../../../src/components/SCard.vue'

const props = defineProps<{ example: string }>()
const plans = [
  { id: 'basic', name: 'Basic', price: '$9/mo', description: 'For individuals' },
  { id: 'pro', name: 'Pro', price: '$29/mo', description: 'For small teams' },
  { id: 'enterprise', name: 'Enterprise', price: '$99/mo', description: 'For organizations' },
]
const elevatedPlans = [{ id: 'starter', name: 'Starter' }, { id: 'pro', name: 'Pro' }]
const topics: { id: string; name: string; variant: CardVariant }[] = [
  { id: 'react', name: 'React', variant: 'blue' }, { id: 'typescript', name: 'TypeScript', variant: 'cyan' },
  { id: 'node', name: 'Node.js', variant: 'green' }, { id: 'python', name: 'Python', variant: 'yellow' },
  { id: 'rust', name: 'Rust', variant: 'orange' }, { id: 'go', name: 'Go', variant: 'teal' },
]
const selected = ref('pro')
const selectedTopics = ref(new Set(['react', 'typescript']))
const breadcrumbs = [{ id: 'home', label: 'Home', href: '/' }, { id: 'docs', label: 'Docs', href: '/docs/' }, { id: 'api', label: 'API Reference' }]
const separators = [{ marker: '›', label: 'Chevron' }, { marker: '→', label: 'Arrow' }, { marker: '·', label: 'Dot' }]
const teamMenu = [{ id: 'design', label: 'Design' }, { id: 'engineering', label: 'Engineering' }, { id: 'separator', separator: true as const }, { id: 'data', label: 'Data' }]
const elevated = computed(() => props.example === 'SelectableCardElevated')
</script>

<template>
  <SStack v-if="example === 'BreadcrumbsCustomSeparator'" direction="vertical" :gap="16">
    <SStack v-for="separator in separators" :key="separator.label" direction="vertical" :gap="4">
      <SText type="supporting" color="secondary">{{ separator.label }}</SText>
      <SBreadcrumbs :label="'Breadcrumb, ' + separator.label + ' separator'" :items="breadcrumbs">
        <template #separator><span :class="{ 'breadcrumb-arrow': separator.label === 'Arrow' }">{{ separator.marker }}</span></template>
      </SBreadcrumbs>
    </SStack>
  </SStack>
  <SBreadcrumbs v-else-if="example === 'BreadcrumbsMenuItem'">
    <SBreadcrumbItem href="/">Home</SBreadcrumbItem>
    <SBreadcrumbItem label="Teams" :menu="teamMenu" />
    <SBreadcrumbItem current>Overview</SBreadcrumbItem>
  </SBreadcrumbs>
  <SGrid v-else-if="example === 'SelectableCardMulti'" :columns="3" :gap="8" :width="400" max-width="100%">
    <SSelectableCard v-for="topic in topics" :key="topic.id" :label="topic.name" :variant="topic.variant"
      :model-value="selectedTopics.has(topic.id)" @update:model-value="$event ? selectedTopics.add(topic.id) : selectedTopics.delete(topic.id)">
      <SText type="body" weight="bold">{{ topic.name }}</SText>
    </SSelectableCard>
  </SGrid>
  <SStack v-else-if="example === 'ProgressBarCustomFormat'" :width="300" max-width="100%" direction="vertical" :gap="4">
    <SProgressBar :value="3.2" :max="5" label="Disk usage" :format-value="(value, max) => value + ' GB / ' + max + ' GB'" />
    <SText type="supporting">1.8 GB remaining</SText>
  </SStack>
  <SGrid v-else-if="elevated" :columns="2" :width="420" max-width="100%" :gap="12">
    <SSelectableCard v-for="plan in elevatedPlans" :key="plan.id" :label="plan.name" elevation="low"
      :model-value="selected === plan.id" @update:model-value="selected = plan.id">
      <SStack direction="vertical"><SText type="body" weight="bold">{{ plan.name }}</SText>
        <SText type="supporting" color="secondary">The resting shadow stays put — the selection ring layers on top.</SText>
      </SStack>
    </SSelectableCard>
  </SGrid>
  <SStack v-else direction="horizontal" :gap="12" wrap>
    <SSelectableCard v-for="plan in plans" :key="plan.id" :label="plan.name" :width="180"
      :model-value="selected === plan.id" @update:model-value="selected = plan.id">
      <SStack direction="vertical" :gap="4">
        <SHeading :level="4">{{ plan.name }}</SHeading>
        <SText type="large" weight="bold">{{ plan.price }}</SText>
        <SText type="supporting" color="secondary">{{ plan.description }}</SText>
      </SStack>
    </SSelectableCard>
  </SStack>
</template>

<style scoped>
.breadcrumb-arrow:dir(rtl) { display: inline-block; transform: scaleX(-1); }
</style>
