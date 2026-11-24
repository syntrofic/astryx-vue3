<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SCenter, SLayout, SLayoutContent, SLayoutFooter, SLayoutHeader, SLayoutPanel, SList, SListItem } from '../../../src'

</script>

<template>
  <SCenter :width="400" max-width="100%">
    <SLayout style="width: 100%" height="fill">
      <template #header>
        <SLayoutHeader :has-divider="true">
          <SCard variant="muted" />
        </SLayoutHeader>
      </template>
      <template #start>
        <SLayoutPanel :has-divider="true" :width="140" role="navigation">
          <SList>
            <SListItem label="Overview" :selected="true" />
            <SListItem label="Analytics" />
            <SListItem label="Reports" />
            <SListItem label="Settings" />
          </SList>
        </SLayoutPanel>
      </template>
      <template #content>
        <SLayoutContent>
          <SCard variant="muted" />
        </SLayoutContent>
      </template>
      <template #footer>
        <SLayoutFooter :has-divider="true">
          <SCard variant="muted" />
        </SLayoutFooter>
      </template>
    </SLayout>
  </SCenter>
</template>
