<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, ref } from 'vue'
import { SAvatar, SBadge, SCarousel, SCard, SHeading, SStack, SSwitch, SText, useSnapPaging } from '../../../src'

const props = defineProps<{ example: string }>()
const browse = [
  { label: 'Design System', text: 'Tokens, components, and patterns' },
  { label: 'Documentation', text: 'API reference and usage guides' },
  { label: 'Sandbox', text: 'Visual testing and previews' },
  { label: 'Library', text: 'Component and hook information' },
  { label: 'Contributing', text: 'Open source development' },
]
const workflow = [
  { label: 'Design', text: 'Create wireframes and prototypes.' },
  { label: 'Develop', text: 'Build components and pages.' },
  { label: 'Test', text: 'Write tests and fix bugs.' },
  { label: 'Deploy', text: 'Ship to production.' },
  { label: 'Monitor', text: 'Track performance and errors.' },
]
const team = [
  { label: 'Alice Chen', text: 'Engineering Lead', tone: 'blue' },
  { label: 'Bob Smith', text: 'Product Designer', tone: 'purple' },
  { label: 'Carol Davis', text: 'Product Manager', tone: 'green' },
  { label: 'Andrew Thomas', text: 'Design Manager', tone: 'red' },
  { label: 'Gina Wilson', text: 'Software Engineer', tone: 'orange' },
] as const
const onboarding = [
  { label: 'Welcome', text: 'Swipe to see what is new.' },
  { label: 'Shared albums', text: 'Invite friends to add their photos.' },
  { label: 'Memories', text: 'See a day from years ago.' },
  { label: 'Search', text: 'Find a photo by what is in it.' },
  { label: 'All set', text: 'Your library is ready.' },
]
const cards = computed(() => props.example === 'CarouselCards')
const people = computed(() => props.example === 'CarouselSnap')
const paging = computed(() => props.example === 'CarouselSnapPaging')
const slides = computed(() => (cards.value ? browse : people.value ? team : paging.value ? onboarding : workflow)
  .map(item => ({ id: item.label, ...item })))
const label = computed(() => cards.value ? 'Feature cards' : people.value ? 'Team members' : paging.value ? 'Onboarding' : 'Workflow steps')
const single = ref(false)
const snapPaging = useSnapPaging(() => ({ pages: single.value ? 'item' : 'view' }))
</script>

<template>
  <SStack :max-width="cards || people || paging ? 520 : 500"
    :padding="cards || people || paging ? 'var(--sy-astryx-spacing-2)' : undefined" gap="var(--sy-astryx-spacing-3)">
    <SText v-if="cards || people" type="body" weight="bold">{{ people ? 'Team members' : 'Browse features' }}</SText>
    <SSwitch v-if="paging" v-model="single" label="One card per flick" />
    <SCarousel :slides="slides" :label="label" :has-snap="paging ? snapPaging : true" :show-controls="people"
      :slide-width="people ? 180 : paging ? 220 : 200" gap="var(--sy-astryx-spacing-2)" navigation="none">
      <template #slide="{ index }">
        <SCard :min-height="people ? 140 : paging ? 160 : cards ? 100 : undefined" :padding="cards || people || paging ? undefined : 3">
          <SStack :h-align="people ? 'center' : undefined" :gap="people ? 'var(--sy-astryx-spacing-3)' : 'var(--sy-astryx-spacing-1)'">
            <SAvatar v-if="people" :name="slides[index]?.label" size="lg" />
            <SStack gap="var(--sy-astryx-spacing-1)" :h-align="people ? 'center' : undefined">
              <SHeading v-if="!cards && !people && !paging" :level="5">{{ slides[index]?.label }}</SHeading>
              <SText v-else type="body" weight="bold">{{ slides[index]?.label }}</SText>
              <SBadge v-if="people && team[index]" :label="team[index].text" :tone="team[index].tone" />
              <SText v-else :type="paging ? 'body' : 'supporting'" color="secondary">{{ slides[index]?.text }}</SText>
            </SStack>
          </SStack>
        </SCard>
      </template>
    </SCarousel>
  </SStack>
</template>
