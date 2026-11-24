<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { computed, ref, useId } from 'vue'
import { SButton, SCard, SDisclosure, SDisclosureGroup, SLink, SStack, SText, useCollapsible } from '../../../src'

const props = defineProps<{ example: string }>()
const steps = [
  { id: 'profile', title: 'Profile', body: 'Name, email, and photo. Changes save as you type; the email address needs confirmation from the new inbox before it takes effect.' },
  { id: 'security', title: 'Security', body: 'Two-factor authentication, active sessions, and recent login history. Signing out of a session revokes its token immediately.' },
  { id: 'billing', title: 'Billing', body: 'Invoices, payment method, and plan. Invoices stay downloadable for seven years, including after a downgrade.' },
]
const answers = [
  { id: 'proration', title: 'How is my bill prorated when I change plans mid-cycle?', body: [
    'Upgrades take effect immediately and we charge the difference for the days remaining in the cycle. Downgrades take effect at the next renewal, so you keep the higher tier until the period you already paid for runs out.',
    'Seat changes work the same way: added seats are prorated to the day, removed seats free up at renewal.',
  ] },
  { id: 'username', title: 'Can I change my username?', body: ['Once every 30 days, from your profile settings. Old links keep working — we redirect them for a year.'] },
  { id: 'cancel', title: 'What happens to my data if I cancel?', body: [
    'Your workspace goes read-only at the end of the billing period. Nothing is deleted for 30 days, so reactivating inside that window restores everything exactly as it was.',
    'After 30 days the workspace and its backups are permanently removed. Export first if you want a copy — an export covers documents, comments, and version history.',
  ] },
  { id: 'discounts', title: 'Do you offer discounts for non-profits or education?', body: ['Yes — 50% off any paid plan for registered non-profits and accredited schools. Email your documentation and we usually apply it within two business days.'] },
]
const areas = [
  { id: 'a', title: 'Region', body: 'Where your data is stored and processed. Changing region migrates existing data and can take up to an hour.' },
  { id: 'b', title: 'Retention', body: 'How long deleted items stay recoverable before being purged.' },
  { id: 'c', title: 'Audit log', body: 'Who can read the log, and how far back it reaches.' },
]
const densities = ['compact', 'balanced', 'spacious'] as const
const selected = ref<readonly string[]>(['profile'])
const index = computed(() => steps.findIndex(step => step.id === selected.value[0]))
const detailsId = useId()
const { isOpen, toggle } = useCollapsible({ isCollapsible: { defaultIsOpen: true }, value: 'release-notes' })
const faq = computed(() => props.example === 'CollapsibleDividedAccordion')
</script>

<template>
  <SStack v-if="example === 'CollapsibleControlledAccordion'" :gap="12" :max-width="440" direction="vertical">
    <SStack direction="horizontal" :gap="8" align="center">
      <SButton variant="secondary" size="sm" :disabled="index <= 0" @click="selected = [steps[index - 1].id]">Previous</SButton>
      <SButton variant="secondary" size="sm" :disabled="index >= steps.length - 1" @click="selected = [steps[index + 1].id]">Next</SButton>
      <SText type="supporting">Step {{ index + 1 }} of {{ steps.length }}</SText>
    </SStack>
    <SDisclosureGroup label="Account setup" :model-value="selected" @update:model-value="$event?.length && (selected = $event)">
      <SStack direction="vertical" :gap="8">
        <SCard v-for="step in steps" :key="step.id">
          <SDisclosure :title="step.title" :value="step.id"><SText type="body" color="secondary">{{ step.body }}</SText></SDisclosure>
        </SCard>
      </SStack>
    </SDisclosureGroup>
  </SStack>
  <SStack v-else-if="faq" direction="vertical" :gap="12" :max-width="560">
    <SText type="label">Billing and plans</SText>
    <SDisclosureGroup label="Billing and plans" dividers default-value="proration">
      <SDisclosure v-for="answer in answers" :key="answer.id" :value="answer.id">
        <template #title><SText type="body" weight="semibold">{{ answer.title }}</SText></template>
        <SStack direction="vertical" :gap="8">
          <SText v-for="paragraph in answer.body" :key="paragraph" type="body" color="secondary">{{ paragraph }}</SText>
          <SLink v-if="answer.id === 'cancel'" href="#export" standalone underline>How to export your workspace</SLink>
        </SStack>
      </SDisclosure>
    </SDisclosureGroup>
  </SStack>
  <SCard v-else-if="example === 'CollapsibleHookUsage'" :width="360" max-width="100%" :padding="16">
    <SStack direction="vertical" :gap="12">
      <SText type="body" weight="bold">Release checklist</SText>
      <SButton variant="secondary" :aria-controls="detailsId" :aria-expanded="isOpen" @click="toggle">{{ isOpen ? 'Hide details' : 'Show details' }}</SButton>
      <div v-if="isOpen" :id="detailsId" role="region" aria-label="Release checklist details">
        <SText type="body" color="secondary">Review docs, run visual checks, and confirm keyboard behavior before shipping the component update.</SText>
      </div>
    </SStack>
  </SCard>
  <SStack v-else direction="vertical" :gap="20" :max-width="420">
    <SStack v-for="density in densities" :key="density" direction="vertical" :gap="4">
      <SText type="supporting">{{ density === 'balanced' ? 'balanced — the default' : density }}</SText>
      <SDisclosureGroup :label="density + ' workspace settings'" dividers :density="density" default-value="a">
        <SDisclosure v-for="area in areas" :key="area.id" :value="area.id">
          <template #title><SText type="body" weight="semibold">{{ area.title }}</SText></template>
          <SText type="body" color="secondary">{{ area.body }}</SText>
        </SDisclosure>
      </SDisclosureGroup>
    </SStack>
  </SStack>
</template>
