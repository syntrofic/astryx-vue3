<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SText } from '../../../src'

</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 16px; max-width: 400px">
    <div>
      <SText type="label" display="block">Break-word (default for multi-line)</SText>
      <div style="width: 200px; border: 1px solid var(--sy-astryx-color-border); padding: 8px">
        <SText type="body" :max-lines="2" word-break="break-word">This is a verylongunbreakableword for a break-word example</SText>
      </div>
    </div>
    <div>
      <SText type="label" display="block">Break-all (default for single-line)</SText>
      <div style="width: 200px; border: 1px solid var(--sy-astryx-color-border); padding: 8px">
        <SText type="body" :max-lines="2" word-break="break-all">Breaks anywhere: abcdefghijklmnopqrstuvwxyz0123456789</SText>
      </div>
    </div>
  </div>
</template>
