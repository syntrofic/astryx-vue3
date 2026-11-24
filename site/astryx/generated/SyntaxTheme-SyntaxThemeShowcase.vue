<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCodeBlock, SStack, SSyntaxTheme, SText, oneDarkPro } from '../../../src'

</script>

<template>
  <SSyntaxTheme :theme="oneDarkPro">
    <SStack direction="vertical" gap="var(--sy-astryx-spacing-2)" style="width: 360px; max-width: 100%">
      <SText type="supporting" weight="bold" color="secondary">One Dark Pro preset</SText>
      <SCodeBlock :code="&quot;async function save() {\n  await api.update(values);\n  toast.show('Saved');\n}&quot;" language="tsx" />
    </SStack>
  </SSyntaxTheme>
</template>
