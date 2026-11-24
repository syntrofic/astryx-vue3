<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { computed, ref } from 'vue'
import {
  SBottomSheetSwitcher, SButton, SCheckbox, SCheckboxGroup, SHeading, SRadio, SRadioGroup,
  SSection, SSeparator, SStack, SText,
} from '../../../src'
import type { BottomSheetStep } from '../../../src'

const props = defineProps<{ example: string }>()
const review = computed(() => props.example === 'BottomSheetSwitcherReviewFlow')
const active = ref<string | null>(null)
const frequency = ref('daily')
const channels = ref<readonly string[]>(['email', 'push'])
const reviewSteps: BottomSheetStep[] = [
  { id: 'review', title: 'Review notification settings', purpose: 'form', height: 'hug' },
  { id: 'confirm', title: 'Confirm settings', height: 'hug' },
]
const setupSteps: BottomSheetStep[] = [
  { id: 'overview', title: 'Set up notifications', height: 'hug' },
  { id: 'frequency', title: 'Notification frequency', height: 'hug' },
  { id: 'channels', title: 'Notification channels', height: 'hug' },
]
const information = [
  ['Important activity', 'Know when someone mentions you or needs your attention.'],
  ['Timely reminders', 'Get a reminder before work reaches its due date.'],
  ['Useful summaries', 'Catch up on anything you may have missed.'],
]
</script>

<template>
  <SButton :label="review ? 'Review settings' : 'Set up notifications'" @click="active = review ? 'review' : 'overview'" />
  <SBottomSheetSwitcher v-model:active-sheet="active" :steps="review ? reviewSteps : setupSteps" hide-title hide-close-button>
    <template #default="{ step, activate, close }">
      <SSection padding="var(--sy-astryx-spacing-4)">
        <SStack gap="var(--sy-astryx-spacing-4)">
          <template v-if="review">
            <SStack gap="var(--sy-astryx-spacing-1)">
              <SHeading :level="3">{{ step.id === 'review' ? 'Review settings' : 'Confirm settings' }}</SHeading>
              <SText type="supporting" color="secondary">{{ step.id === 'review'
                ? 'Daily summaries will be sent by email.' : 'Your notification settings are ready to save.' }}</SText>
            </SStack>
            <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" h-align="end">
              <SButton v-if="step.id === 'review'" label="Cancel" variant="secondary" @click="close" />
              <SButton v-else label="Back" variant="secondary" @click="activate('review')" />
              <SButton v-if="step.id === 'review'" label="Continue" @click="activate('confirm')" />
              <SButton v-else label="Save" @click="close" />
            </SStack>
          </template>
          <template v-else>
            <SStack gap="var(--sy-astryx-spacing-1)">
              <SHeading :level="3">{{ step.id === 'overview' ? 'Set up notifications'
                : step.id === 'frequency' ? 'How often?' : 'Where should we notify you?' }}</SHeading>
              <SText type="supporting" color="secondary">Step {{ step.id === 'overview' ? 1 : step.id === 'frequency' ? 2 : 3 }} of 3</SText>
            </SStack>
            <SSeparator />
            <template v-if="step.id === 'overview'">
              <SText type="supporting" color="secondary">Stay informed about activity that matters without checking back throughout the day.</SText>
              <SStack gap="var(--sy-astryx-spacing-3)">
                <SStack v-for="[title, detail] in information" :key="title" gap="var(--sy-astryx-spacing-1)">
                  <SText type="label">{{ title }}</SText>
                  <SText type="supporting" color="secondary">{{ detail }}</SText>
                </SStack>
              </SStack>
            </template>
            <SRadioGroup v-else-if="step.id === 'frequency'" v-model="frequency" label="Notification frequency" hide-label>
              <SRadio label="Immediately" value="immediately" />
              <SRadio label="Daily" value="daily" />
              <SRadio label="Weekly" value="weekly" />
            </SRadioGroup>
            <template v-else>
              <SText type="supporting" color="secondary">Choose any combination. You can change these preferences later.</SText>
              <SCheckboxGroup v-model="channels" label="Notification channels" hide-label>
                <SCheckbox label="Email" value="email" />
                <SCheckbox label="Push notifications" value="push" />
                <SCheckbox label="Text messages" value="text" />
              </SCheckboxGroup>
            </template>
            <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" h-align="end">
              <SButton v-if="step.id === 'overview'" label="Cancel" variant="secondary" @click="close" />
              <SButton v-else label="Back" variant="secondary" @click="activate(step.id === 'frequency' ? 'overview' : 'frequency')" />
              <SButton v-if="step.id === 'channels'" label="Finish" @click="close" />
              <SButton v-else label="Continue" @click="activate(step.id === 'overview' ? 'frequency' : 'channels')" />
            </SStack>
          </template>
        </SStack>
      </SSection>
    </template>
  </SBottomSheetSwitcher>
</template>
