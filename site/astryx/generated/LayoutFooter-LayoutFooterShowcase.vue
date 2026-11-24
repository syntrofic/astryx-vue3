<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SCard, SCenter, SLayout, SLayoutContent, SLayoutFooter, SLayoutHeader, SLayoutPanel, SStack, useToast } from '../../../src'

const showToast = useToast()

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
        <SLayoutPanel :has-divider="true" :width="140">
          <SCard variant="muted" />
        </SLayoutPanel>
      </template>
      <template #content>
        <SLayoutContent>
          <SCard variant="muted" />
        </SLayoutContent>
      </template>
      <template #footer>
        <SLayoutFooter :has-divider="true">
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" h-align="end">
            <SButton label="Cancel" variant="secondary" @click="showToast({&quot;body&quot;:&quot;Demo: your changes would be discarded here&quot;})">Cancel</SButton>
            <SButton label="Save" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: your changes would be saved here&quot;})">Save</SButton>
          </SStack>
        </SLayoutFooter>
      </template>
    </SLayout>
  </SCenter>
</template>
