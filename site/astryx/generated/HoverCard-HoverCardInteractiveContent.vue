<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SHoverCard, SIcon, SLink, SStack, SText } from '../../../src'

</script>

<template>
  <SText type="body">Read more in the <SHoverCard label="Preview" side="bottom">  <template #trigger>    <SLink href="#" :underline="true">Getting Started Guide</SLink>  </template>  <template #default>    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" style="max-width: 280px">      <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="start">        <SIcon name="template:link" size="sm" color="secondary" />        <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">          <SText type="label">Getting Started Guide</SText>          <SText type="body" color="secondary">Learn how to set up your first project, invite team members, and configure your workspace.</SText>          <SText type="supporting" color="secondary">docs.example.com/getting-started</SText>        </SStack>      </SStack>    </SStack>  </template></SHoverCard>.</SText>
</template>
