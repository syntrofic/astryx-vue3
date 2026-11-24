<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SCard, SHeading, SSection, SToolbar, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SCard style="width: 500px; max-width: 100%; height: 100%; margin-top: 260px">
    <SToolbar label="User list actions" size="sm" :dividers="[&quot;bottom&quot;]">
      <template #start>
        <SHeading :level="4">Card title</SHeading>
      </template>
      <template #end>
        <SButton label="Filter" variant="ghost" icon="template:funnel" :icon-only="true" @click="showToast({&quot;body&quot;:&quot;Demo: user filters would open here&quot;})" />
        <SButton label="Add user" icon="template:add" :icon-only="true" @click="showToast({&quot;body&quot;:&quot;Demo: an add-user form would open here&quot;})" />
      </template>
    </SToolbar>
    <SSection />
  </SCard>
</template>
