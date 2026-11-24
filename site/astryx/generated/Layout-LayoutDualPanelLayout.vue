<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SHeading, SLayout, SLayoutContent, SLayoutHeader, SLayoutPanel, SList, SListItem, SStack, SText } from '../../../src'

</script>

<template>
  <SCard width="100%" style="max-width: 500px">
    <SLayout>
      <template #header>
        <SLayoutHeader :has-divider="true">
          <SHeading :level="4">File Browser</SHeading>
        </SLayoutHeader>
      </template>
      <template #start>
        <SLayoutPanel :width="120" :has-divider="true">
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-1)">
            <SText type="label" color="secondary">Folders</SText>
            <SList>
              <SListItem label="Documents" />
              <SListItem label="Projects" :selected="true" />
              <SListItem label="Downloads" />
            </SList>
          </SStack>
        </SLayoutPanel>
      </template>
      <template #content>
        <SLayoutContent>
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
            <SText type="label" color="secondary">Files</SText>
            <SCard variant="muted">
              <SText type="body">Select a folder to view its contents</SText>
            </SCard>
          </SStack>
        </SLayoutContent>
      </template>
      <template #end>
        <SLayoutPanel :width="120" :has-divider="true">
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)">
            <SText type="label" color="secondary">Details</SText>
            <SText type="body">Select a file to view details</SText>
          </SStack>
        </SLayoutPanel>
      </template>
    </SLayout>
  </SCard>
</template>
