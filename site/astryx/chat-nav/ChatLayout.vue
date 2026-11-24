<script setup lang="ts">
import { ref } from 'vue'
import { SChatConversation, SChatMessage, SChatSendButton } from '../../../src'
defineProps<{example:string}>()
const draft=ref('');const messages=ref(['Welcome back!','Can you help me prepare the launch checklist?','Absolutely. Let’s start with owners and dates.'])
function send(){if(draft.value.trim()){messages.value.push(draft.value);draft.value=''}}
</script>
<template><section class="layout-demo"><SChatConversation :layout="example==='ChatLayoutPanelChat'?'panel':'feed'" :density="example==='ChatLayoutPanelChat'?'compact':'balanced'" height="22rem" initial-position="end"><SChatMessage v-for="(text,i) in messages" :key="i" :message-role="i===1?'user':'assistant'" :author="i===1?'You':'Astra'" :source="text"/><template #composer><div class="compose"><input v-model="draft" placeholder="Write a message…" @keydown.enter="send"/><SChatSendButton :can-send="!!draft.trim()" @send="send"/></div></template></SChatConversation></section></template>
<style scoped>.layout-demo{padding:1rem;max-width:46rem}.compose{display:flex;gap:.5rem;padding:.5rem}.compose input{flex:1;min-width:0}</style>
