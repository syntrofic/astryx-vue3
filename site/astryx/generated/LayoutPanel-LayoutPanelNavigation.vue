<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCard, SCenter, SLayout, SLayoutContent, SLayoutPanel, SList, SListItem } from '../../../src'

</script>

<template>
  <SCenter :width="400" max-width="100%">
    <SLayout style="width: 100%" height="fill">
      <template #start>
        <SLayoutPanel :has-divider="true" :width="140" role="navigation">
          <SList>
            <SListItem label="Overview" :selected="true" />
            <SListItem label="Analytics" />
            <SListItem label="Settings" />
          </SList>
        </SLayoutPanel>
      </template>
      <template #content>
        <SLayoutContent>
          <SCard variant="muted" />
        </SLayoutContent>
      </template>
    </SLayout>
  </SCenter>
</template>
