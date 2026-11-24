<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">
import { ref } from 'vue'
import { SFieldset, STextField } from '../../../src'
const email = ref('')
</script>
<template><SFieldset legend="Contact details" description="We will never share your email."><STextField v-model="email" label="Email" type="email" placeholder="you@example.com" /></SFieldset></template>
