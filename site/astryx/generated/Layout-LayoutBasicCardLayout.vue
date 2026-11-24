<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SButton, SCard, SHeading, SLayout, SLayoutContent, SLayoutFooter, SLayoutHeader, SStack, SText, useToast } from '../../../src'

const showToast = useToast()

</script>

<template>
  <SCard :height="300" width="100%" style="max-width: 400px">
    <SLayout>
      <template #header>
        <SLayoutHeader :has-divider="true">
          <SHeading :level="4">Card Title</SHeading>
        </SLayoutHeader>
      </template>
      <template #content>
        <SLayoutContent>
          <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
            <SText type="body">This is a basic card layout with a header, scrollable content area, and footer. The layout automatically handles padding and spacing between sections.</SText>
            <SText type="body">When content exceeds the available height, the content area scrolls independently while the header and footer stay fixed in place.</SText>
            <SText type="body">This pattern works well for modal dialogs, detail panels, and any card where the amount of content is unpredictable.</SText>
            <SText type="body">The dividers between header, content, and footer provide clear visual boundaries between the fixed and scrollable regions.</SText>
          </SStack>
        </SLayoutContent>
      </template>
      <template #footer>
        <SLayoutFooter :has-divider="true">
          <SStack direction="horizontal" gap="var(--sy-astryx-spacing-2)" h-align="end">
            <SButton label="Cancel" variant="secondary" @click="showToast({&quot;body&quot;:&quot;Demo: your edits would be discarded here&quot;})">Cancel</SButton>
            <SButton label="Save" variant="primary" @click="showToast({&quot;body&quot;:&quot;Demo: your changes would be saved here&quot;})">Save</SButton>
          </SStack>
        </SLayoutFooter>
      </template>
    </SLayout>
  </SCard>
</template>
