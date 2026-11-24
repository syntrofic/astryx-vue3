<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
      <SText type="supporting" color="secondary">Body text</SText>
      <SText type="body" display="block" :strikethrough="undefined" :tabular-numbers="undefined">Body text for paragraphs and general content</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
      <SText type="supporting" color="secondary">Large text</SText>
      <SText type="large" display="block" :strikethrough="undefined" :tabular-numbers="undefined">Large text for introductions and callouts</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
      <SText type="supporting" color="secondary">Label text</SText>
      <SText type="label" display="block" :strikethrough="undefined" :tabular-numbers="undefined">Label text for form fields and section titles</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
      <SText type="supporting" color="secondary">Supporting text</SText>
      <SText type="supporting" display="block" :strikethrough="undefined" :tabular-numbers="undefined">Supporting text for captions and metadata</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
      <SText type="supporting" color="secondary">Code text</SText>
      <SText type="code" display="block" :strikethrough="undefined" :tabular-numbers="undefined">const theme = defineTheme({})</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
      <SText type="supporting" color="secondary">Strikethrough</SText>
      <SText type="body" display="block" :strikethrough="true" :tabular-numbers="undefined">Body text with strikethrough decoration</SText>
    </SStack>
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-0)">
      <SText type="supporting" color="secondary">Tabular numbers</SText>
      <SText type="body" display="block" :strikethrough="undefined" :tabular-numbers="true">1,234.56  78.90  100,000.00</SText>
    </SStack>
  </SStack>
</template>
