<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SKbd, SStack, SText } from '../../../src'

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SText type="body">Press <SKbd keys="mod+k" /> to open the command palette.</SText>
    <SText type="body">Use <SKbd keys="mod+shift+p" /> to access all commands.</SText>
    <SText type="body">Press <SKbd keys="escape" /> to close the dialog.</SText>
    <SText type="body">Navigate with <SKbd keys="up" /> and <SKbd keys="down" /> arrow keys, then press <SKbd keys="enter" /> to select.</SText>
  </SStack>
</template>
