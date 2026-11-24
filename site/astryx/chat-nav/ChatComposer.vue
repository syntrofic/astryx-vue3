<script setup lang="ts">
import { computed, ref } from 'vue'
import { SChatComposerInput, SChatSendButton } from '../../../src'
defineProps<{example:string}>()
const draft=ref('');const sent=ref<string[]>([]);const streaming=ref(false);const disabled=computed(()=>draft.value.trim().length===0)
function submit(){if(disabled.value)return;sent.value.push(draft.value);draft.value=''}
</script>
<template><section class="composer-demo">
 <div class="transcript"><p v-for="(text,i) in sent" :key="i"><strong>You:</strong> {{text}}</p><p v-if="!sent.length" class="muted">Messages you send appear here.</p></div>
 <div class="composer" :class="{flat:example==='ChatComposerFlat'}"><SChatComposerInput v-model="draft" :label="example==='ChatComposerValidation'?'Message (required)':'Message to Astra'" :placeholder="example==='ChatComposerSimple'?'Ask a question…':example==='ChatComposerAttachments'?'Describe the files you attach…':'Message Astra…'" :invalid="example==='ChatComposerValidation'&&!draft" @submit="submit"/><div class="actions"><span v-if="example==='ChatComposerAttachments'">＋ Attach files</span><span v-else-if="example==='ChatComposerFooterActions'">⌕ Search　 ·　 ✨ Improve</span><span v-else-if="example==='ChatComposerFullFeatured'">＋　 Tools　 ⌕</span><span v-else-if="example==='ChatComposerStreaming'">{{streaming?'Astra is responding…':'Ready to respond'}}</span><SChatSendButton :can-send="!disabled" :status="streaming?'streaming':'ready'" @send="submit" @stop="streaming=false"/></div></div>
 <button v-if="example==='ChatComposerStreaming'" @click="streaming=!streaming">{{streaming?'Stop response':'Simulate response'}}</button>
</section></template>
<style scoped>.composer-demo{display:grid;gap:1rem;max-width:44rem;padding:1rem}.transcript{min-height:5rem}.muted{opacity:.6}.composer{border:1px solid var(--sy-color-border,#ccc);border-radius:1rem;padding:.5rem}.composer.flat{border-radius:.3rem}.actions{display:flex;align-items:center;justify-content:space-between;padding:.35rem .5rem;font-size:.875rem;opacity:.8}</style>
