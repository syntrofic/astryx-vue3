<script setup lang="ts">
import { ref } from 'vue'
import { SChatSystemMessage } from '../../../src'
defineProps<{example:string}>()
const status=ref('Searching the web…')
</script>
<template><section class="system-preview">
 <template v-if="example==='ChatSystemMessageShowcase'"><SChatSystemMessage text="Conversation started" variant="divider"/><SChatSystemMessage text="Astra joined the conversation" icon="sparkles"/><SChatSystemMessage text="Searching for reliable sources" icon="search" announce/></template>
 <template v-else-if="example==='ChatSystemMessageStatusUpdates'"><SChatSystemMessage :text="status" icon="loader" announce/><button @click="status=status==='Searching the web…'?'Found 3 useful sources':'Searching the web…'">Update status</button></template>
 <template v-else-if="example==='ChatSystemMessageVariants'"><SChatSystemMessage text="Default status message"/><SChatSystemMessage text="Today · 10:30 AM" variant="divider" label="Today, 10:30 AM"/></template>
 <SChatSystemMessage v-else text="A new source was added to the answer." icon="document"/>
</section></template>
<style scoped>.system-preview{display:grid;gap:1rem;padding:1rem;justify-items:start}</style>
