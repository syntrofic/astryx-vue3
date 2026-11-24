<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, reactive, ref } from 'vue'
import { SBadge, SBanner, SButton, SCard, SIcon, SInput, SSpinner, SStack, SStepper, SText, useToast } from '../../../src'
import type { StepperItem } from '../../../src'

const props = defineProps<{ example: string }>()
const steps = (labels: string[], details: string[] = []): StepperItem[] => labels.map((label, index) => ({
  label, value: String(index), description: details[index],
}))
const indicators = steps(['Account', 'Profile', 'Settings', 'Review'])
const statusSteps: StepperItem[] = [
  { value: '0', label: 'Email verified', description: 'you@example.com', tone: 'success' },
  { value: '1', label: 'Phone verified', description: '+1 (555) 012-3456', tone: 'success' },
  { value: '2', label: 'Identity document', description: 'Passport upload failed', tone: 'error' },
  { value: '3', label: 'Address verification', description: 'Pending review', tone: 'accent' },
  { value: '4', label: 'Background check', description: 'Skipped', optional: true },
  { value: '5', label: 'Account activated' },
]
const customSteps = steps(['Project details', 'Review the build', 'Deploy', 'Live'],
  ['Name it and point us at the source', 'What we detected from your default branch', 'Ships to production'])
  .map(step => ({ ...step, indicator: 'number' as const }))
const stepModes = ['none', 'auto', 'number', 'icon'] as const
const icons = ['info', 'search', 'wrench', 'check']
const email = { value: 'email', label: 'Verify email' }
const payment = { value: 'payment', label: 'Add a payment method', number: 2 }
const singleStates: { label: string; item: StepperItem; state: 'current' | 'complete' | 'pending'; icon?: string; spinner?: boolean }[] = [
  { label: 'Completed', item: email, state: 'complete' },
  { label: 'Current', item: email, state: 'current' },
  { label: 'Upcoming', item: payment, state: 'pending' },
  { label: 'Disabled', item: { ...payment, disabled: true }, state: 'pending' },
  { label: 'Completed, with a status', item: { ...email, tone: 'warning' }, state: 'complete' },
]
const singleIndicators: typeof singleStates = [
  { label: 'auto (default)', item: email, state: 'complete' },
  { label: 'number', item: { ...email, indicator: 'number' }, state: 'complete' },
  { label: 'Custom node', item: email, state: 'complete', icon: 'wrench' },
  { label: 'none', item: { ...email, indicator: 'none' }, state: 'complete' },
  { label: 'Spinner (in progress)', item: email, state: 'current', spinner: true },
]
const modes = computed(() => props.example === 'StepperIndicatorModes')
const single = computed(() => ['StepIndicator', 'StepStates'].includes(props.example))
const custom = computed(() => props.example === 'StepperCustomContent')
const address = computed(() => props.example === 'StepContent')
const repo = computed(() => props.example === 'StepShowcase')
const responsive = computed(() => props.example === 'StepperWidthResponsiveCollapse')
const onTrack = computed(() => props.example.startsWith('StepperOnTrack'))
const variants = computed<StepperItem[]>(() => {
  switch (props.example) {
    case 'StepperOnTrackHorizontal': return steps(['Workspace', 'Team', 'Integrations', 'Import', 'Launch'])
      .map(step => ({ ...step, indicator: 'number' }))
    case 'StepperOnTrackVertical': return steps(['Create workspace', 'Invite team members', 'Set up integrations', 'Import data', 'Launch'],
      ['Name and configure your workspace', 'Add collaborators by email', 'Connect Slack, GitHub, Jira', 'Bring in existing projects', 'Go live with your team'])
    case 'StepperStatus': return statusSteps
    case 'StepperWidthResponsiveCollapse': return steps(['Cart', 'Shipping', 'Delivery', 'Payment'], ['', 'Where it goes'])
    case 'StepperCustomContent': return customSteps
    case 'StepContent': return [{ value: '1', number: 2, label: 'Billing address', description: 'Used for invoices and tax calculation' }]
    case 'StepShowcase': return [{ value: '1', number: 2, label: 'Connect a repository', description: 'Astryx reads your build settings from the default branch' }]
    default: return steps(['Cart', 'Shipping', 'Payment', 'Review', 'Confirm'])
  }
})
const vertical = computed(() => custom.value || address.value || repo.value
  || ['StepperOnTrackVertical', 'StepperStatus'].includes(props.example))
const selection = ref(custom.value ? '0' : address.value || repo.value || responsive.value ? '1'
  : props.example === 'StepperStatus' ? '3' : '2')
const form = reactive({ street: '', city: '', name: '', url: '' })
const toast = useToast()
</script>

<template>
  <SStack v-if="single" direction="horizontal" wrap :gap="example === 'StepIndicator' ? 'var(--sy-astryx-spacing-6)' : 'var(--sy-astryx-spacing-8)'">
    <SStack v-for="row in example === 'StepIndicator' ? singleIndicators : singleStates" :key="row.label"
      :width="example === 'StepIndicator' ? 190 : 220" max-width="100%">
      <SText type="label">{{ row.label }}</SText>
      <SStepper :label="row.label" :steps="[row.item]" :default-value="row.state === 'current' ? row.item.value : null"
        :completed="row.state === 'complete' ? [row.item.value] : []" :interactive="row.item.disabled" orientation="vertical">
        <template v-if="row.icon || row.spinner" #indicator>
          <SSpinner v-if="row.spinner" size="md" shade="inherit" decorative />
          <SIcon v-else :name="row.icon" size="sm" />
        </template>
      </SStepper>
    </SStack>
  </SStack>
  <SStack v-else-if="modes" direction="horizontal" wrap gap="var(--sy-astryx-spacing-12)">
    <SStack v-for="mode in stepModes" :key="mode" :max-width="220">
      <SText type="label" style="text-transform: capitalize">{{ mode === 'icon' ? 'Custom icon' : mode }}</SText>
      <SStepper v-model="selection" :label="mode" :steps="indicators.map(step => ({ ...step, indicator: mode === 'icon' ? 'auto' : mode }))"
        orientation="vertical" interactive>
        <template v-if="mode === 'icon'" #indicator="{ index }"><SIcon :name="icons[index]" size="sm" /></template>
      </SStepper>
    </SStack>
  </SStack>
  <SStepper v-else v-model="selection" :label="address ? 'Billing address' : repo ? 'Connect a repository' : 'Steps'"
    :steps="variants" :interactive="!address && !repo" :orientation="vertical ? 'vertical' : 'horizontal'"
    :style="custom || address || responsive ? { width: 'min(100%, ' + (custom ? 680 : address ? 400 : 320) + 'px)' } : undefined"
    :indicator-position="onTrack ? 'on-track' : 'separated'"
    :horizontal-options="responsive ? { minimumStepWidth: 112, collapsedVariant: 'withLabelAndControls' } : undefined">
    <template v-if="address || custom" #content="{ step, status }">
      <SStack v-if="status === 'current'" gap="var(--sy-astryx-spacing-3)">
        <template v-if="address">
          <SInput v-model="form.street" label="Street" placeholder="1 Hacker Way" />
          <SInput v-model="form.city" label="City" placeholder="Menlo Park" />
          <div><SButton label="Save address" @click="toast({ body: 'Demo: the billing address would save here' })" /></div>
        </template>
        <template v-else-if="step.value === '0'">
          <SStack direction="horizontal" wrap gap="var(--sy-astryx-spacing-3)">
            <SInput v-model="form.name" label="Project name" placeholder="My awesome project" style="flex: 1 1 220px" />
            <SInput v-model="form.url" label="Repository URL" placeholder="https://github.com/..." style="flex: 1 1 220px" />
          </SStack>
          <div><SButton label="Continue" @click="selection = '1'" /></div>
        </template>
        <template v-else-if="step.value === '1'">
          <SCard variant="muted" :padding="3">
            <SStack gap="var(--sy-astryx-spacing-2)">
              <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
                <SText type="label">Next.js 15</SText><SBadge label="Detected" tone="success" />
              </SStack>
              <SText type="supporting">Build command <code>next build</code> · Output <code>.next</code> · Node 20</SText>
            </SStack>
          </SCard>
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)">
            <SButton label="Back" variant="secondary" @click="selection = '0'" />
            <SButton label="Looks right" @click="selection = '2'" />
          </SStack>
        </template>
        <template v-else-if="step.value === '2'">
          <SBanner tone="info" title="First deploy takes a few minutes" description="Later deploys reuse the build cache and finish in under a minute." />
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)">
            <SButton label="Back" variant="secondary" @click="selection = '1'" />
            <SButton label="Deploy now" @click="selection = '3'" />
          </SStack>
        </template>
      </SStack>
    </template>
  </SStepper>
</template>
