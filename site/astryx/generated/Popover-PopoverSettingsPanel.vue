<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SButton, SHeading, SPopover, SSeparator, SStack, SSwitch } from '../../../src'

const notifications = ref(true)
const darkMode = ref(false)
const sounds = ref(true)

</script>

<template>
  <SPopover side="bottom" label="Settings" :width="280">
    <template #trigger>
      <SButton label="Settings">Settings</SButton>
    </template>
    <template #default>
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
        <SHeading :level="4">Settings</SHeading>
        <SSeparator />
        <SSwitch label="Notifications" description="Receive push notifications" v-model="notifications" />
        <SSwitch label="Dark mode" description="Use dark color theme" v-model="darkMode" />
        <SSwitch label="Sounds" description="Play sounds for actions" v-model="sounds" />
      </SStack>
    </template>
  </SPopover>
</template>
