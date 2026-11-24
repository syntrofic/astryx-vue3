<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SButton, SDropdown, SIcon, SStack, SText } from '../../../src'

const lastAction = ref(null)

</script>

<template>
  <SStack direction="vertical" gap="var(--sy-astryx-spacing-3)">
    <SDropdown label="Manage team" :items="[{&quot;id&quot;:&quot;action-0&quot;,&quot;label&quot;:&quot;Invite member&quot;},{&quot;id&quot;:&quot;action-1&quot;,&quot;label&quot;:&quot;Edit roles&quot;},{&quot;id&quot;:&quot;action-2&quot;,&quot;kind&quot;:&quot;separator&quot;},{&quot;id&quot;:&quot;action-3&quot;,&quot;label&quot;:&quot;Transfer ownership&quot;,&quot;disabled&quot;:true},{&quot;id&quot;:&quot;action-4&quot;,&quot;label&quot;:&quot;Delete team&quot;,&quot;disabled&quot;:true}]" @action="id =&gt; { switch (id) { case &quot;action-0&quot;: lastAction = &quot;Invite&quot;; break; case &quot;action-1&quot;: lastAction = &quot;Edit roles&quot;; break } }">
      <template #trigger>
        <SButton label="Manage team" variant="secondary">
          <template #end><SIcon name="chevronDown" size="sm" /></template>
        </SButton>
      </template>
    </SDropdown>
    <template v-if="lastAction">
      <SText type="supporting" color="secondary">Last action: {{ lastAction }}</SText>
    </template>
    <SText type="supporting" color="secondary">Destructive actions are disabled for non-admin users</SText>
  </SStack>
</template>
