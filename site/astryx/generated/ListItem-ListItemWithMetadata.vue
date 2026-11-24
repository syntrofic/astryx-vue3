<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SIcon, SList, SListItem, SText } from '../../../src'

</script>

<template>
  <SList header="Inbox" density="compact" :dividers="true">
    <SListItem label="Launch checklist" description="3 tasks still need an owner" :selected="true" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SIcon name="check" size="sm" color="success" />
      </template>
      <template #end>
        <SBadge label="3" tone="blue" />
      </template>
    </SListItem>
    <SListItem label="Security review" description="Waiting on approval" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SIcon name="warning" size="sm" color="warning" />
      </template>
      <template #end>
        <SText color="secondary">Yesterday</SText>
      </template>
    </SListItem>
    <SListItem label="Old incident report" description="Archived and read-only" :disabled="true">
      <template #start>
        <SIcon name="copy" size="sm" color="secondary" />
      </template>
      <template #end>
        <SText color="secondary">Apr 12</SText>
      </template>
    </SListItem>
  </SList>
</template>
