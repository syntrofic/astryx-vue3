<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SBadge, SIcon, SList, SListItem } from '../../../src'

</script>

<template>
  <SList header="Team" :dividers="true">
    <SListItem label="Ada Lovelace" description="Design systems engineer" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SAvatar name="Ada Lovelace" size="sm" />
      </template>
      <template #end>
        <SBadge label="Owner" tone="purple" />
      </template>
    </SListItem>
    <SListItem label="Grace Hopper" description="Platform infrastructure" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SAvatar name="Grace Hopper" size="sm" />
      </template>
      <template #end>
        <SBadge label="On call" tone="blue" />
      </template>
    </SListItem>
    <SListItem label="Invite teammate" description="Send an invitation to collaborate" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SIcon name="info" size="sm" color="secondary" />
      </template>
    </SListItem>
  </SList>
</template>
