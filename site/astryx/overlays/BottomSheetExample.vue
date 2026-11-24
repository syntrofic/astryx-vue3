<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, reactive, ref } from 'vue'
import { SButton, SCheckbox, SCheckboxGroup, SHeading, SIcon, SInput, SItem, SSection, SSeparator, SSheet, SStack, SText, STextArea } from '../../../src'
import type { PanelSnapPoint } from '../../../src'

const props = defineProps<{ example: string }>()
const open = ref(false)
const noScrim = computed(() => props.example === 'BottomSheetNoScrim')
const keyboard = computed(() => props.example === 'BottomSheetMobileKeyboard')
const snaps = computed(() => props.example === 'BottomSheetSnapPoints')
const heights = computed(() => props.example === 'BottomSheetHeights')
const choices = {
  hug: 'Hug fits short, bounded content.',
  capped: 'Capped starts at a comfortable mid-height for lists and filters.',
  tall: 'Tall reserves most of the viewport for long or changing content.',
} as const
const height = ref<keyof typeof choices>('hug')
const sheetTitle = computed(() => noScrim.value ? 'Place details' : keyboard.value ? 'Edit profile'
  : snaps.value ? 'Directions to the Ferry Building' : heights.value ? height.value + ' height' : 'Filters')
const clicks = ref(0)
const profile = reactive({ name: '', email: '', company: '', role: '', bio: '', notes: '' })
const filters = ref<readonly string[]>([])
const snapPoints: PanelSnapPoint[] = ['96px', '50%']
const snap = ref<PanelSnapPoint | null>(null)
const steps = [
  ['location', 'Head northeast on Mission St', 'Toward 3rd St', '350 ft'],
  ['arrow-right', 'Turn right onto 3rd St', 'Pass Yerba Buena Gardens on your left', '0.2 mi'],
  ['arrow-up', 'Continue onto Kearny St', 'Stay in the right lane', '0.4 mi'],
  ['arrow-left', 'Turn left onto Market St', 'Cable car crossing ahead', '0.6 mi'],
  ['arrow-right', 'Bear right onto Sutter St', 'Toward the Financial District', '0.3 mi'],
  ['arrow-up', 'Continue on Sansome St', 'Four blocks, past Pine St', '0.5 mi'],
  ['undo', 'Make a U-turn at Washington St', 'Construction detour until March', '150 ft'],
  ['arrow-right', 'Turn right onto Battery St', 'Follow signs for the Embarcadero', '0.4 mi'],
  ['arrow-left', 'Turn left onto Sacramento St', 'Toward the waterfront', '0.2 mi'],
  ['arrow-right', 'Turn right onto The Embarcadero', 'Bay Bridge on your right', '0.5 mi'],
  ['arrow-up', 'Continue past Pier 14', 'Ferry terminal signage begins here', '0.3 mi'],
  ['flag', 'Arrive at the Ferry Building', 'Parking garage entrance on Washington St', '—'],
]
function show(next?: keyof typeof choices) {
  if (next) height.value = next
  snap.value = null
  open.value = true
}
</script>

<template>
  <SSection v-if="noScrim" padding="var(--sy-astryx-spacing-4)">
    <SStack gap="var(--sy-astryx-spacing-3)">
      <SHeading :level="3">Nearby places</SHeading>
      <SText type="body">Background interactions: {{ clicks }}</SText>
      <SButton label="Interact with page" variant="secondary" @click="clicks++" />
      <SButton label="Show place details" @click="show()" />
    </SStack>
  </SSection>
  <SStack v-else-if="heights" direction="horizontal" gap="var(--sy-astryx-spacing-2)" wrap>
    <SButton v-for="choice in ['hug', 'capped', 'tall'] as const" :key="choice" :label="'Open ' + choice" @click="show(choice)" />
  </SStack>
  <SStack v-else-if="snaps" gap="var(--sy-astryx-spacing-3)" align="start">
    <SText type="body">This sheet has two extra stops: half the viewport, and a 96px peek. Drag the handle down to collapse it, then back up — it rests at each stop instead of following your finger.</SText>
    <SButton label="Show directions" @click="show()" />
  </SStack>
  <SButton v-else :label="keyboard ? 'Edit profile' : 'Open sheet'" @click="show()" />
  <SSheet v-model:open="open" v-model:snap-point="snap" :title="sheetTitle"
    :height="noScrim ? 'hug' : keyboard || snaps ? 'tall' : heights ? height : 'capped'"
    :snap-points="snaps ? snapPoints : undefined" :modal="!noScrim" hide-title hide-close-button>
    <form v-if="keyboard" @submit.prevent="open = false">
      <SStack gap="var(--sy-astryx-spacing-4)">
        <SHeading :level="3">Edit profile</SHeading>
        <SSeparator />
        <SText type="supporting" color="secondary">Focus fields throughout the form to see them remain visible above the mobile keyboard.</SText>
        <SInput v-model="profile.name" label="Name" />
        <SInput v-model="profile.email" label="Email" type="email" />
        <SInput v-model="profile.company" label="Company" />
        <SInput v-model="profile.role" label="Role" />
        <STextArea v-model="profile.bio" label="Bio" :rows="5" />
        <STextArea v-model="profile.notes" label="Notes" :rows="5" />
        <SButton label="Save profile" type="submit" />
      </SStack>
    </form>
    <SStack v-else gap="var(--sy-astryx-spacing-4)">
      <template v-if="snaps">
        <SStack gap="var(--sy-astryx-spacing-1)">
          <SHeading :level="3">Ferry Building</SHeading>
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)">
            <SText type="label">18 min</SText>
            <SText type="supporting">3.7 mi · arrive 9:41 AM</SText>
          </SStack>
        </SStack>
        <SSeparator />
        <SStack gap="0px">
          <SItem v-for="[icon, label, detail, distance] in steps" :key="label" :label="label" :description="detail">
            <template #start><SIcon :name="'template:' + icon" size="sm" /></template>
            <template #end><SText type="supporting">{{ distance }}</SText></template>
          </SItem>
        </SStack>
        <SSeparator />
        <SButton label="Start" @click="open = false" />
      </template>
      <template v-else>
        <SHeading :level="3">{{ noScrim ? 'Central Park' : sheetTitle }}</SHeading>
        <SSeparator />
        <SText v-if="noScrim" type="body">The page remains visible and interactive behind this sheet.</SText>
        <SText v-else-if="heights" type="body">{{ choices[height] }}</SText>
        <SCheckboxGroup v-else v-model="filters" label="Filters" hide-label>
          <SCheckbox label="In stock" value="stock" />
          <SCheckbox label="On sale" value="sale" />
          <SCheckbox label="Free shipping" value="shipping" />
        </SCheckboxGroup>
        <SButton :label="noScrim ? 'Close details' : heights ? 'Close' : 'Apply'" @click="open = false" />
      </template>
    </SStack>
  </SSheet>
</template>
