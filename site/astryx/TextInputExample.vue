<script setup lang="ts">
// Ported from Astryx's TextInput examples. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, reactive } from 'vue'
import { SInput, SStack, SText, type FieldStatus } from '../../src'

const props = defineProps<{ id: string }>()
type InputProps = InstanceType<typeof SInput>['$props']
type ExampleField = Pick<InputProps, 'type' | 'label' | 'placeholder' | 'size' | 'status' | 'disabled' | 'loading' |
  'clearable' | 'startIcon' | 'description' | 'labelTooltip' | 'required' | 'optional'> & {
  label: string
  value?: string
}
const invalidEmail: FieldStatus = { type: 'error', message: 'Please enter a valid email address.' }
const drafts: Record<string, readonly ExampleField[]> = {
  TextInputIcon: [
    { label: 'Full name', placeholder: 'Sarah Chen', startIcon: 'template:user' },
    { label: 'Email', placeholder: 'sarah@company.com', startIcon: 'template:mail', type: 'email' },
    { label: 'Password', placeholder: 'Enter your password', startIcon: 'template:lock', type: 'password' },
  ],
  TextInputSearch: [
    { label: 'Search field', placeholder: 'Search projects…', startIcon: 'template:search', clearable: true },
    { label: 'Search field with value', value: 'design systems', placeholder: 'Filter…', startIcon: 'template:search', clearable: true },
  ],
  TextInputShowcase: [{ label: 'Name', placeholder: 'Enter your name' }],
  TextInputSizes: [
    { label: 'Small', size: 'sm', placeholder: 'Enter a value' },
    { label: 'Medium', size: 'md', placeholder: 'Enter a value' },
    { label: 'Large', size: 'lg', placeholder: 'Enter a value' },
  ],
  TextInputStates: [
    { label: 'Error message', value: 'sarah@', status: invalidEmail, placeholder: 'Enter a value' },
    { label: 'Warning message', value: 'sarah_chen', placeholder: 'Enter a value',
      status: { type: 'warning', message: 'This username is already taken — try adding a number.' } },
    { label: 'Success message', value: 'https://sarahchen.dev', placeholder: 'Enter a value',
      status: { type: 'success', message: 'URL is valid and reachable.' } },
    { label: 'Status without message', value: 'test', status: { type: 'error' }, placeholder: 'Enter a value' },
    { label: 'Disabled field', disabled: true, placeholder: 'Enter a value' },
    { label: 'Loading field', loading: true, value: 'sarahc' },
  ],
  TextInputTypes: [
    { label: 'Default field', placeholder: 'Enter your email',
      description: 'Descriptions can be used to provide additional information about a field.' },
    { label: 'Password field', value: 'hunter42', type: 'password', placeholder: 'Enter a value' },
    { label: 'Email field', value: 'sarah@example.com', type: 'email', placeholder: 'Enter a value' },
    { label: 'Field tooltip', placeholder: 'Enter your API key', labelTooltip: 'Your unique API key for authentication. Keep this secret!' },
    { label: 'Required field', placeholder: 'Enter your username', required: true },
    { label: 'Optional field', placeholder: 'Enter your nickname', optional: true },
  ],
}
const controls = computed(() => (drafts[props.id] ?? []).map(({ value, ...field }) => field))
const values = reactive(Object.fromEntries((drafts[props.id] ?? []).map(({ label, value }) => [label, value ?? ''])))
const statusVariants = [
  { variant: 'attached', title: 'attached (default)', description: 'Message overlaps directly below the input.' },
  { variant: 'detached', title: 'detached', description: 'Message floats below as a separate element with spacing.' },
] as const
const statusValues = reactive({ attached: 'sarah@', detached: 'sarah@' })
</script>

<template>
  <SStack v-if="id === 'TextInputStatusVariant'" direction="horizontal" gap="var(--sy-space-5)" width="640px" max-width="100%" wrap>
    <SStack v-for="{ variant, title, description } in statusVariants" :key="variant" gap="var(--sy-space-2)" width="300px" max-width="100%">
      <SText type="label">{{ title }}</SText>
      <SInput v-model="statusValues[variant]" label="Email" placeholder="you@example.com" :status="invalidEmail" :status-variant="variant" />
      <SText type="supporting">{{ description }}</SText>
    </SStack>
  </SStack>
  <SStack v-else gap="var(--sy-space-3)" width="300px" max-width="100%">
    <SInput v-for="field in controls" :key="field.label" v-model="values[field.label]" v-bind="field" />
  </SStack>
</template>
