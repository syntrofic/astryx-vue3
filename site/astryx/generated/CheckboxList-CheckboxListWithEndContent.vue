<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SBadge, SCheckbox, SCheckboxGroup } from '../../../src'

const value = ref(["free"])

</script>

<template>
  <SCheckboxGroup label="Add-on packages" :dividers="true" v-model="value">
    <SCheckbox label="Free tier" value="free" description="Basic features included">
      <template #end>
        <SBadge tone="success" label="$0/mo" />
      </template>
    </SCheckbox>
    <SCheckbox label="Pro tier" value="pro" description="Advanced analytics and integrations">
      <template #end>
        <SBadge tone="info" label="$9/mo" />
      </template>
    </SCheckbox>
    <SCheckbox label="Enterprise" value="enterprise" description="Custom solutions and dedicated support">
      <template #end>
        <SBadge tone="purple" label="Custom" />
      </template>
    </SCheckbox>
  </SCheckboxGroup>
</template>
