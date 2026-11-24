<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SCard, SHeading, SStack, SToolbar, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)" style="width: 500px; max-width: 100%">
    <SCard>
      <SToolbar label="Small toolbar" size="sm">
        <template #start>
          <SHeading :level="4">Small</SHeading>
        </template>
        <template #end>
          <SButton label="Filter" variant="ghost" icon="template:funnel" :icon-only="true" @click="showToast({&quot;body&quot;:&quot;Demo: filters would open here&quot;})" />
          <SButton label="Add" icon="template:add" @click="showToast({&quot;body&quot;:&quot;Demo: a new item form would open here&quot;})" />
        </template>
      </SToolbar>
    </SCard>
    <SCard>
      <SToolbar label="Medium toolbar" size="md">
        <template #start>
          <SHeading :level="4">Medium</SHeading>
        </template>
        <template #end>
          <SButton label="Filter" variant="ghost" icon="template:funnel" :icon-only="true" @click="showToast({&quot;body&quot;:&quot;Demo: filters would open here&quot;})" />
          <SButton label="Add" icon="template:add" @click="showToast({&quot;body&quot;:&quot;Demo: a new item form would open here&quot;})" />
        </template>
      </SToolbar>
    </SCard>
    <SCard>
      <SToolbar label="Large toolbar" size="lg">
        <template #start>
          <SHeading :level="4">Large</SHeading>
        </template>
        <template #end>
          <SButton label="Filter" variant="ghost" icon="template:funnel" :icon-only="true" @click="showToast({&quot;body&quot;:&quot;Demo: filters would open here&quot;})" />
          <SButton label="Add" icon="template:add" @click="showToast({&quot;body&quot;:&quot;Demo: a new item form would open here&quot;})" />
        </template>
      </SToolbar>
    </SCard>
  </SStack>
</template>
