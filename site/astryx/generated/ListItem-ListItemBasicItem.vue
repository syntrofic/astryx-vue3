<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SList, SListItem } from '../../../src'

</script>

<template>
  <SList header="Account settings" :dividers="true">
    <SListItem label="Profile" description="Name, avatar, and bio" />
    <SListItem label="Notifications" description="Email and push alerts" />
    <SListItem label="Security" description="Password and two-factor auth" />
  </SList>
</template>
