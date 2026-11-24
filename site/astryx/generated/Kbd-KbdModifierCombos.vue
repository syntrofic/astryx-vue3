<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SKbd, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)">
      <SKbd keys="mod+k" />
      <SKbd keys="shift+enter" />
      <SKbd keys="ctrl+c" />
      <SKbd keys="alt+tab" />
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)">
      <SKbd keys="mod+shift+z" />
      <SKbd keys="ctrl+alt+delete" />
      <SKbd keys="mod+shift+p" />
    </SStack>
    <SStack direction="horizontal" gap="var(--sy-astryx-spacing-4)">
      <SText type="body">Special keys and aliases:</SText>
      <SKbd keys="escape" />
      <SKbd keys="esc" />
      <SKbd keys="enter" />
      <SKbd keys="return" />
      <SKbd keys="backspace" />
      <SKbd keys="tab" />
      <SKbd keys="space" />
    </SStack>
  </SStack>
</template>
