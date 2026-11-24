<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SHeading, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-6)" width="100%" style="max-width: 400px">
    <SStack direction="vertical">
      <SHeading :level="1">Dashboard Overview</SHeading>
      <SText type="supporting" display="block">Last updated 5 minutes ago</SText>
    </SStack>
    <SStack direction="vertical">
      <SHeading :level="2">Recent Activity</SHeading>
      <SText type="body" display="block">Here's what's been happening in your workspace.</SText>
    </SStack>
    <SStack direction="vertical">
      <SHeading :level="3">Today</SHeading>
      <SText type="body" display="block">• Project Alpha updated<br>• 3 new comments<br>• Task completed</SText>
    </SStack>
  </SStack>
</template>
