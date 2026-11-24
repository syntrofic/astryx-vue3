<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCode, SHeading, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SHeading :level="3">Heading with <SCode>inline code</SCode></SHeading>
    <SText type="body">Body text with <SCode>inline code</SCode></SText>
    <SText type="supporting">Supporting text with <SCode>inline code</SCode></SText>
    <SText type="label">Label text with <SCode>inline code</SCode></SText>
  </SStack>
</template>
