<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SButton, SDropdown, SStack, SText } from '../../../src'

const lastAction = ref(null)

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SDropdown label="More actions" :items="[{&quot;id&quot;:&quot;action-0&quot;,&quot;label&quot;:&quot;Copy link&quot;},{&quot;id&quot;:&quot;action-1&quot;,&quot;label&quot;:&quot;Download&quot;},{&quot;id&quot;:&quot;action-2&quot;,&quot;label&quot;:&quot;Print&quot;},{&quot;id&quot;:&quot;action-3&quot;,&quot;kind&quot;:&quot;separator&quot;},{&quot;id&quot;:&quot;action-4&quot;,&quot;label&quot;:&quot;Report&quot;}]" @action="id =&gt; { switch (id) { case &quot;action-0&quot;: lastAction = &quot;Copy link&quot;; break; case &quot;action-1&quot;: lastAction = &quot;Download&quot;; break; case &quot;action-2&quot;: lastAction = &quot;Print&quot;; break; case &quot;action-4&quot;: lastAction = &quot;Report&quot;; break } }">
      <template #trigger>
        <SButton label="More actions" variant="ghost" icon="template:more-horizontal" icon-only />
      </template>
    </SDropdown>
    <template v-if="lastAction">
      <SText type="supporting" color="secondary">Last action: {{ lastAction }}</SText>
    </template>
  </SStack>
</template>
