<script setup lang="ts">
import { ref } from 'vue'
import { SChatSendButton } from '../../../src'
defineProps<{example:string}>()
const status=ref<'ready'|'submitted'|'streaming'|'error'>('ready');const sent=ref(0)
function send(){sent.value++;status.value='submitted';setTimeout(()=>{status.value='streaming'},500)}
function stop(){status.value='ready'}
</script>
<template><section class="send-demo"><SChatSendButton :status="example==='ChatSendButtonStates'?status:'ready'" :can-send="example!=='ChatSendButtonStates'||status==='ready'" :appearance="example==='ChatSendButtonShowcase'?'text':'icon'" :size="example==='ChatSendButtonStates'?'sm':'md'" @send="send" @stop="stop"><template v-if="example==='ChatSendButtonCustomIcon'" #sendIcon>➤</template><template v-if="example==='ChatSendButtonCustomIcon'" #stopIcon>■</template></SChatSendButton><span>Sent {{sent}} times · {{status}}</span><button v-if="example==='ChatSendButtonStates'" @click="status=status==='error'?'ready':'error'">Toggle error state</button><span v-else-if="example==='ChatSendButtonInComposer'" class="mock-input">Message input　↵</span></section></template>
<style scoped>.send-demo{padding:1rem;display:flex;align-items:center;gap:.75rem;flex-wrap:wrap}.mock-input{border:1px solid var(--sy-color-border,#ccc);border-radius:.5rem;padding:.6rem 1rem;min-width:15rem}</style>
