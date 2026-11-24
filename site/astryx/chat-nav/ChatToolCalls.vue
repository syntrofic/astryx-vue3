<script setup lang="ts">
import { ref } from 'vue'
import { SChatToolCalls } from '../../../src'
import type { ChatToolCall } from '../../../src/chat/types'
defineProps<{example:string}>()
const calls=ref<ChatToolCall[]>([{id:'search-1',name:'Search web',target:'Searching release notes',status:'complete',duration:'1.2s',detail:true},{id:'fetch-2',name:'Fetch page',target:'docs.example.com',status:'running',detail:true},{id:'parse-3',name:'Extract key points',status:'pending'}])
function complete(){calls.value=calls.value.map(call=>({...call,status:'complete'}))}
</script>
<template><section class="tools-demo"><SChatToolCalls :calls="calls" label="Research tools" default-open><template #detail="{call}"><p>{{call.target||'Preparing structured output'}} — {{call.duration||'In progress'}}</p></template></SChatToolCalls><button v-if="example==='ChatToolCallsInteractiveToolCalls'" @click="complete">Mark all complete</button><p v-else-if="example==='ChatToolCallsStatuses'">Statuses: complete, running, pending. A failed request can show its error beside the call.</p><p v-else-if="example==='ChatToolCallsToolCallsWithNodes'">Tool outputs can include a result node with a preview.</p></section></template>
<style scoped>.tools-demo{padding:1rem;display:grid;gap:1rem;max-width:38rem}</style>
