<script setup lang="ts">
import { ref } from 'vue'
import { SMobileNavToggle } from '../../../src'
defineProps<{example:string}>()
const open=ref(false)
</script>
<template><section class="toggle-demo"><SMobileNavToggle v-model:open="open" :label="open?'Close workspace navigation':'Open workspace navigation'"/><p>Navigation is {{open?'open':'closed'}}.</p></section></template>
<style scoped>.toggle-demo{padding:1rem;display:flex;align-items:center;gap:1rem}</style>
