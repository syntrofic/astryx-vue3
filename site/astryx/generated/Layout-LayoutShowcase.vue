<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SBadge, SButton, SHeading, SLayout, SLayoutContent, SLayoutFooter, SLayoutHeader, SLayoutPanel, SList, SListItem, SSection, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SSection padding="var(--sy-astryx-spacing-4)">
    <SLayout height="fill">
      <template #header>
        <SLayoutHeader :has-divider="true">
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" v-align="center">
            <SHeading :level="4">Projects</SHeading>
            <SBadge tone="info" label="3 active" />
          </SStack>
        </SLayoutHeader>
      </template>
      <template #start>
        <SLayoutPanel :has-divider="true" :width="140">
          <SList>
            <SListItem label="Dashboard" :selected="true" />
            <SListItem label="Analytics" />
            <SListItem label="Settings" />
          </SList>
        </SLayoutPanel>
      </template>
      <template #content>
        <SLayoutContent>
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
            <SHeading :level="5">Welcome back</SHeading>
            <SText type="body" color="secondary">You have 3 active projects and 2 pending reviews.</SText>
          </SStack>
        </SLayoutContent>
      </template>
      <template #footer>
        <SLayoutFooter :has-divider="true">
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" h-align="end">
            <SButton label="New Project" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: a new project would be created here&quot;})">New Project</SButton>
          </SStack>
        </SLayoutFooter>
      </template>
    </SLayout>
  </SSection>
</template>
