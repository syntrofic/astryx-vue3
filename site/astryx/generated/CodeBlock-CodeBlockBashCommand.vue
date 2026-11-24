<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCodeBlock, SStack } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-4)" style="width: 100%; max-width: 400px">
    <SCodeBlock code="npm install @astryxdesign/core" language="bash" :show-language-label="false" style="width: 100%" />
    <SCodeBlock code="yarn add @astryxdesign/theme-neutral" language="bash" :show-language-label="false" style="width: 100%" />
    <SCodeBlock :code="&quot;astryx upgrade --from 0.6.0 --apply --path apps/web/src --install-deps\nnpm run build&quot;" language="bash" :show-language-label="false" style="width: 100%" />
  </SStack>
</template>
