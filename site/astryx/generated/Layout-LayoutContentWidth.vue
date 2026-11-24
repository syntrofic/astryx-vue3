<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SHeading, SLayout, SLayoutContent, SLayoutFooter, SLayoutHeader, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SLayout height="fill" :content-width="360">
    <template #header>
      <SLayoutHeader :has-divider="true">
        <SHeading :level="4">Centered Form</SHeading>
      </SLayoutHeader>
    </template>
    <template #content>
      <SLayoutContent>
        <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
          <SText type="body">The contentWidth prop constrains content to a maximum width and centers it within the layout. Dividers remain full-bleed while content stays narrow and readable.</SText>
          <SText type="body" color="secondary">Common widths: 640 for forms, 960 for content pages.</SText>
        </SStack>
      </SLayoutContent>
    </template>
    <template #footer>
      <SLayoutFooter :has-divider="true">
        <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" h-align="end">
          <SButton label="Cancel" variant="secondary" @click="showToast({&quot;body&quot;:&quot;Demo: your edits would be discarded here&quot;})">Cancel</SButton>
          <SButton label="Submit" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: the form would be sent here&quot;})">Submit</SButton>
        </SStack>
      </SLayoutFooter>
    </template>
  </SLayout>
</template>
