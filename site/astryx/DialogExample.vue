<script setup lang="ts">
// Ported from Astryx's Dialog examples. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, reactive, ref } from 'vue'
import { SAdaptiveDialog, SButton, SCard, SDialog, SInput, SStack, SText, STextArea } from '../../src'
import data from './dialog-data.json'

const props = defineProps<{ id: string }>()
const open = ref(false)
const startingProfile = () => ({ name: 'Ruby Cheung', email: 'ruby@example.com', bio: 'Design systems engineer', notes: '' })
const profiles = reactive({ inline: startingProfile(), modal: startingProfile() })
const examples = {
  DialogAdaptivePresentation: { title: 'Edit profile', purpose: 'form', width: 480, maxHeight: '75dvh', submit: 'Save profile' },
  DialogConfirmationDialog: { title: 'Delete project?', purpose: 'form', width: 400, submit: 'Delete', destructive: true,
    body: 'This will permanently delete "Marketing Dashboard" and all of its data. This action cannot be undone.' },
  DialogFormDialog: { title: 'Edit profile', description: 'Update your display name and bio', purpose: 'form', width: 480, submit: 'Save' },
  DialogFullscreenDialog: { title: 'Documentation', description: 'Everything you need to get started', variant: 'fullscreen', submit: 'Close' },
  DialogScrollingContent: { title: 'Terms and Conditions', maxHeight: '50dvh', submit: 'Accept', cancel: 'Decline' },
  DialogShowcase: { title: 'Modal Title', body: 'Dialog content goes here.' },
  DialogWithSubtitle: { title: 'Transfer project ownership', description: 'This action requires confirmation from the new owner',
    purpose: 'required', submit: 'Transfer',
    body: 'You are about to transfer "Marketing Dashboard" to Sarah Chen. Once accepted, you will lose admin access.' },
} as const
const example = computed(() => examples[props.id as keyof typeof examples] as {
  title: string; description?: string; purpose?: 'form' | 'required'; width?: number; maxHeight?: string;
  variant?: 'fullscreen'; submit?: string; cancel?: string; destructive?: boolean; body?: string;
})
const adaptive = computed(() => props.id === 'DialogAdaptivePresentation')
const fullscreen = computed(() => props.id === 'DialogFullscreenDialog')
const ordinary = computed(() => !adaptive.value && !fullscreen.value)
const surfaces = computed<readonly ('inline' | 'modal')[]>(() => props.id === 'DialogShowcase' ? ['inline']
  : ordinary.value ? ['inline', 'modal'] : ['modal'])

function activate(surface: 'inline' | 'modal') {
  if (surface === 'inline' && props.id !== 'DialogShowcase') {
    profiles.modal = startingProfile()
    open.value = true
  } else if (surface === 'modal') {
    open.value = false
  }
}

function surfaceProps(surface: 'inline' | 'modal') {
  const current = example.value
  const settings = { title: current.title, description: current.description, purpose: current.purpose,
    width: current.width, maxHeight: surface === 'inline' && props.id === 'DialogScrollingContent' ? 360 : current.maxHeight,
    showCloseButton: props.id !== 'DialogWithSubtitle' }
  return adaptive.value ? { ...settings, touchPresentation: 'bottom-sheet' as const, bottomSheetHeight: 'tall' as const }
    : { ...settings, inline: surface === 'inline', variant: current.variant }
}
</script>

<template>
  <SButton v-if="adaptive" label="Edit profile" @click="open = true" />
  <SCard v-else-if="fullscreen">
    <SStack gap="var(--sy-space-3)">
      <SStack gap="var(--sy-space-1)">
        <SText type="body" weight="bold">Help &amp; Documentation</SText>
        <SText type="supporting" color="secondary">5 articles · Last updated Apr 2026</SText>
      </SStack>
      <SButton label="Open documentation" variant="secondary" @click="open = true" />
    </SStack>
  </SCard>

  <component v-for="surface in surfaces" :key="surface" :is="adaptive ? SAdaptiveDialog : SDialog"
    v-bind="surfaceProps(surface)" :open="surface === 'inline' || open" @update:open="value => !value && activate(surface)">
    <SStack v-if="adaptive" gap="var(--sy-space-4)">
      <SText type="supporting" color="secondary">
        This example uses a bottom sheet on touch devices with a coarse pointer and no hover at widths up to 1024 px.
      </SText>
      <SText type="supporting" color="secondary">
        With the form purpose, Escape dismisses the sheet. The scrim and swipe gesture leave the form open.
      </SText>
      <SInput v-model="profiles.modal.name" label="Name" />
      <SInput v-model="profiles.modal.email" label="Email" type="email" />
      <STextArea v-model="profiles.modal.notes" label="Notes" :rows="6" />
    </SStack>
    <SStack v-else-if="id === 'DialogFormDialog'" gap="var(--sy-space-4)">
      <SInput v-model="profiles[surface].name" label="Display name" placeholder="Enter your name" />
      <STextArea v-model="profiles[surface].bio" label="Bio" placeholder="Tell us about yourself" />
    </SStack>
    <SStack v-else-if="fullscreen" gap="var(--sy-space-4)">
      <SStack v-for="{ title, body } in data.articles" :key="title" gap="var(--sy-space-1)">
        <SText type="body" weight="bold">{{ title }}</SText>
        <SText type="body">{{ body }}</SText>
      </SStack>
    </SStack>
    <SStack v-else-if="id === 'DialogScrollingContent'" gap="var(--sy-space-3)">
      <SText v-for="(term, index) in data.terms" :key="index" type="body">{{ index + 1 }}. {{ term }}</SText>
    </SStack>
    <SText v-else type="body">{{ example.body }}</SText>

    <template #footer>
      <SStack v-if="example.submit" direction="horizontal" justify="end" gap="var(--sy-space-2)" wrap>
        <SButton v-if="!fullscreen" variant="secondary" :label="example.cancel ?? 'Cancel'" @click="activate(surface)" />
        <SButton :variant="example.destructive ? 'destructive' : 'primary'" :label="example.submit" @click="activate(surface)" />
      </SStack>
    </template>
  </component>
</template>
