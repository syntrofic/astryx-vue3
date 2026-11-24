<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SAvatar, SBadge, SList, SListItem } from '../../../src'

</script>

<template>
  <SList :dividers="true">
    <SListItem label="Alex Johnson" description="Hey, are we still on for lunch tomorrow?" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SAvatar name="Alex Johnson" :size="40" />
      </template>
      <template #end>
        <SBadge label="2" />
      </template>
    </SListItem>
    <SListItem label="Sam Rivera" description="I pushed the latest changes to the repo" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SAvatar name="Sam Rivera" :size="40" />
      </template>
    </SListItem>
    <SListItem label="Jordan Lee" description="Can you review the design spec when you get a chance?" :interactive="true" @activate="() =&gt; {}">
      <template #start>
        <SAvatar name="Jordan Lee" :size="40" />
      </template>
      <template #end>
        <SBadge label="5" />
      </template>
    </SListItem>
  </SList>
</template>
