<script setup lang="ts">
import { ref } from 'vue'
import { SChatComposerInput, SChatDictationButton } from '../../../src'
defineProps<{example:string}>()
const text=ref('');const listening=ref(false);const pasted=ref('')
</script>
<template><section class="hook-demo"><template v-if="example==='useChatDictationHookUsage'"><div class="row"><SChatDictationButton :hide-when-unsupported="false" @transcript="(chunk,final)=>text+=chunk+(final?' ':'')" @listening-change="listening=$event"/><span>{{listening?'Listening for speech…':'Press the microphone to dictate'}}</span></div><SChatComposerInput v-model="text" placeholder="Dictated speech appears here"/></template><template v-else-if="example==='useChatPasteAsTokenHookUsage'"><SChatComposerInput v-model="text" :paste-as-token="{onPaste:(_event,content)=>{pasted=content.slice(0,60);return true}}" placeholder="Paste text to turn it into a token"/><p v-if="pasted">Captured pasted content: {{pasted}}</p></template><template v-else><SChatDictationButton :hide-when-unsupported="false" @transcript="(chunk,final)=>text+=chunk+(final?' ':'')"/><SChatComposerInput v-model="text" placeholder="Speech recognition transcript"/><p>Speech recognition support is detected by the browser when you activate the microphone.</p></template></section></template>
<style scoped>.hook-demo{padding:1rem;display:grid;gap:.75rem;max-width:36rem}.row{display:flex;align-items:center;gap:.75rem}</style>
