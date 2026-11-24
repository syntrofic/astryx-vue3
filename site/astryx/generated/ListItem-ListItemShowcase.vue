<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SIcon, SList, SListItem } from '../../../src'

</script>

<template>
  <SList header="Settings" :dividers="true">
    <SListItem label="Notifications" description="Push, email, and SMS alerts" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SIcon name="info" />
      </template>
      <template #end>
        <SBadge label="3 new" tone="blue" />
      </template>
    </SListItem>
    <SListItem label="Privacy" description="Manage data sharing preferences" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SIcon name="eyeSlash" />
      </template>
    </SListItem>
    <SListItem label="Appearance" description="Theme, font size, and display" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SIcon name="wrench" />
      </template>
    </SListItem>
    <SListItem label="Billing" description="Plans and payment methods" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SIcon name="copy" />
      </template>
      <template #end>
        <SBadge label="Pro" tone="purple" />
      </template>
    </SListItem>
  </SList>
</template>
