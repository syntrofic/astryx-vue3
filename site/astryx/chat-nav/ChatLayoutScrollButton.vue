<script setup lang="ts">
import { ref } from 'vue'
import { SChatScrollButton } from '../../../src'
defineProps<{example:string}>()
const visible=ref(true);const clicks=ref(0)
</script>
<template><section class="scroll-demo"><SChatScrollButton :visible="visible" :label="example==='ChatLayoutScrollButtonLabels'?'Jump to latest':'New messages'" :accessible-label="example==='ChatLayoutScrollButtonLabels'?'Scroll to the latest reply':''" @click="clicks++;visible=false"/><p v-if="!visible">Latest message reached · activated {{clicks}} time(s)</p><button @click="visible=!visible">{{visible?'Hide button':'Show button'}}</button></section></template>
<style scoped>.scroll-demo{padding:1rem;display:flex;gap:1rem;align-items:center;flex-wrap:wrap}</style>
