<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SCard, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)" width="100%" style="max-width: 500px">
    <SCard padding="var(--sy-astryx-spacing-4)">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
        <SText type="supporting" color="secondary">Start (left)</SText>
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)" h-align="start">
          <SButton label="Cancel" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: your edits would be discarded here&quot;})" />
          <SButton label="Save" variant="primary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: your changes would be saved here&quot;})" />
        </SStack>
      </SStack>
    </SCard>
    <SCard padding="var(--sy-astryx-spacing-4)">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
        <SText type="supporting" color="secondary">Center</SText>
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)" h-align="center">
          <SButton label="Cancel" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: your edits would be discarded here&quot;})" />
          <SButton label="Save" variant="primary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: your changes would be saved here&quot;})" />
        </SStack>
      </SStack>
    </SCard>
    <SCard padding="var(--sy-astryx-spacing-4)">
      <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)">
        <SText type="supporting" color="secondary">End (right)</SText>
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-1)" h-align="end">
          <SButton label="Cancel" variant="secondary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: your edits would be discarded here&quot;})" />
          <SButton label="Save" variant="primary" size="sm" @click="showToast({&quot;body&quot;:&quot;Demo: your changes would be saved here&quot;})" />
        </SStack>
      </SStack>
    </SCard>
  </SStack>
</template>
