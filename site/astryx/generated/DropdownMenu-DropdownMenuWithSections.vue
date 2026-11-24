<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SButton, SDropdown, SIcon, SStack, SText } from '../../../src'

const lastAction = ref(null)

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SDropdown label="File" :items="[{&quot;id&quot;:&quot;action-0&quot;,&quot;kind&quot;:&quot;section&quot;,&quot;label&quot;:&quot;Create&quot;,&quot;items&quot;:[{&quot;id&quot;:&quot;action-0-0&quot;,&quot;label&quot;:&quot;New document&quot;},{&quot;id&quot;:&quot;action-0-1&quot;,&quot;label&quot;:&quot;New spreadsheet&quot;},{&quot;id&quot;:&quot;action-0-2&quot;,&quot;label&quot;:&quot;New folder&quot;}]},{&quot;id&quot;:&quot;action-1&quot;,&quot;kind&quot;:&quot;section&quot;,&quot;label&quot;:&quot;Manage&quot;,&quot;items&quot;:[{&quot;id&quot;:&quot;action-1-0&quot;,&quot;label&quot;:&quot;Share&quot;},{&quot;id&quot;:&quot;action-1-1&quot;,&quot;label&quot;:&quot;Move&quot;},{&quot;id&quot;:&quot;action-1-2&quot;,&quot;label&quot;:&quot;Archive&quot;}]}]" @action="id =&gt; { switch (id) { case &quot;action-0-0&quot;: lastAction = &quot;New document&quot;; break; case &quot;action-0-1&quot;: lastAction = &quot;New spreadsheet&quot;; break; case &quot;action-0-2&quot;: lastAction = &quot;New folder&quot;; break; case &quot;action-1-0&quot;: lastAction = &quot;Share&quot;; break; case &quot;action-1-1&quot;: lastAction = &quot;Move&quot;; break; case &quot;action-1-2&quot;: lastAction = &quot;Archive&quot;; break } }">
      <template #trigger>
        <SButton label="File" variant="ghost">
          <template #end><SIcon name="chevronDown" size="sm" /></template>
        </SButton>
      </template>
    </SDropdown>
    <template v-if="lastAction">
      <SText type="supporting" color="secondary">Selected: {{ lastAction }}</SText>
    </template>
  </SStack>
</template>
