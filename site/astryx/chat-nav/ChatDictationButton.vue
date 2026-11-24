<script setup lang="ts">
import { ref } from 'vue'
import { SChatDictationButton } from '../../../src'
defineProps<{example:string}>()
const status=ref('Ready');const transcript=ref('')
</script>
<template><section class="dictation-button"><SChatDictationButton :hide-when-unsupported="false" :size="example==='ChatDictationButtonBasic'?'sm':'md'" @listening-change="status=$event?'Listening':'Ready'" @transcript="(text,final)=>transcript+=text+(final?' ':'')"/><p>{{status}} · {{transcript||'Activate dictation to add speech.'}}</p><p v-if="example==='ChatDictationButtonShowcase'">The microphone control reports transcript and listening state.</p></section></template>
<style scoped>.dictation-button{padding:1rem;display:flex;align-items:center;gap:.75rem;flex-wrap:wrap}</style>
