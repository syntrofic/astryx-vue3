<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { ref } from 'vue'
import { SRadio, SRadioGroup } from '../../../src'

const value = ref("standard")

</script>

<template>
  <SRadioGroup label="Shipping method" v-model="value">
    <SRadio label="Standard" value="standard" description="5–7 business days" />
    <SRadio label="Express" value="express" description="2–3 business days" />
    <SRadio label="Overnight" value="overnight" description="Next business day" />
    <SRadio label="Same day" value="sameday" description="Not available in your area" :disabled="true" />
  </SRadioGroup>
</template>
