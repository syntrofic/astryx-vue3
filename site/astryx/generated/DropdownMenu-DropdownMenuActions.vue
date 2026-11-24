<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SButton, SDropdown, SIcon, SStack, SText } from '../../../src'

const lastAction = ref(null)

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SDropdown label="Actions" :items="[{&quot;id&quot;:&quot;action-0&quot;,&quot;label&quot;:&quot;Edit&quot;},{&quot;id&quot;:&quot;action-1&quot;,&quot;label&quot;:&quot;Duplicate&quot;},{&quot;id&quot;:&quot;action-2&quot;,&quot;label&quot;:&quot;Move to folder&quot;},{&quot;id&quot;:&quot;action-3&quot;,&quot;kind&quot;:&quot;separator&quot;},{&quot;id&quot;:&quot;action-4&quot;,&quot;label&quot;:&quot;Archive&quot;},{&quot;id&quot;:&quot;action-5&quot;,&quot;label&quot;:&quot;Delete&quot;}]" @action="id =&gt; { switch (id) { case &quot;action-0&quot;: lastAction = &quot;Edit&quot;; break; case &quot;action-1&quot;: lastAction = &quot;Duplicate&quot;; break; case &quot;action-2&quot;: lastAction = &quot;Move&quot;; break; case &quot;action-4&quot;: lastAction = &quot;Archive&quot;; break; case &quot;action-5&quot;: lastAction = &quot;Delete&quot;; break } }">
      <template #trigger>
        <SButton label="Actions" variant="secondary">
          <template #end><SIcon name="chevronDown" size="sm" /></template>
        </SButton>
      </template>
    </SDropdown>
    <template v-if="lastAction">
      <SText type="supporting" color="secondary">Last action: {{ lastAction }}</SText>
    </template>
  </SStack>
</template>
