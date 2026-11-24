<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SRadio, SRadioGroup, SText } from '../../../src'

const value = ref("")

</script>

<template>
  <SRadioGroup label="Plan" v-model="value">
    <SRadio label="Free" value="free">
      <template #end>
        <SText type="body" color="secondary">$0/mo</SText>
      </template>
    </SRadio>
    <SRadio label="Pro" value="pro">
      <template #end>
        <SText type="body" color="secondary">$9/mo</SText>
      </template>
    </SRadio>
    <SRadio label="Enterprise" value="enterprise">
      <template #end>
        <SText type="body" color="secondary">Custom</SText>
      </template>
    </SRadio>
  </SRadioGroup>
</template>
