<script setup lang="ts">
import { ref } from 'vue'
import { SChatDictationButton } from '../../../src'
defineProps<{example:string}>()
const transcript=ref('');const listening=ref(false)
</script>
<template><section class="dictation-demo"><div class="composer"><span>{{transcript||'Your dictated message will appear here.'}}</span><SChatDictationButton :hide-when-unsupported="false" :continuous="example==='ChatDictationDictationInComposer'" @transcript="(text,final)=>transcript+=text+(final?' ':'')" @listening-change="listening=$event"/><span v-if="example==='ChatDictationSizes'">Small and medium controls are available.</span></div><p>{{listening?'Listening…':example==='ChatDictationDictationStates'?'Try the control to see browser support and permission states.':'Dictation state is reflected in the button.'}}</p><button @click="transcript=''">Clear transcript</button></section></template>
<style scoped>.dictation-demo{padding:1rem;display:grid;gap:1rem;max-width:36rem}.composer{border:1px solid var(--sy-color-border,#ccc);border-radius:.75rem;padding:.75rem;display:flex;align-items:center;gap:.75rem;flex-wrap:wrap}</style>
