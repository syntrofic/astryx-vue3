<script setup lang="ts">
import { ref } from 'vue'
import { SChatComposerInput } from '../../../src'
const props=defineProps<{example:string}>()
const value=ref(props.example==='ChatComposerInputControlledInput'?'Draft saved here':'')
const people=[{id:'maya',value:'@Maya',label:'Maya Chen',expandedText:'Maya Chen'},{id:'alex',value:'@Alex',label:'Alex Rivera',expandedText:'Alex Rivera'}]
const commands=[{id:'summarize',value:'/summarize',label:'Summarize'},{id:'rewrite',value:'/rewrite',label:'Rewrite'}]
const triggers=[{character:'@',search:(query:string)=>people.filter(item=>item.label.toLowerCase().includes(query.toLowerCase()))},{character:'/',search:(query:string)=>commands.filter(item=>item.value.slice(1).startsWith(query))}]
</script>
<template><section class="input-demo"><SChatComposerInput v-model="value" :disabled="example==='ChatComposerInputDisabled'" :triggers="example==='ChatComposerInputMentionTrigger'?[triggers[0]]:example==='ChatComposerInputSlashCommands'?[triggers[1]]:example==='ChatComposerInputMultipleTriggers'?triggers:[]" :placeholder="example==='ChatComposerInputMentionTrigger'?'Type @ to mention someone…':example==='ChatComposerInputSlashCommands'?'Type / for a command…':'Write a message…'"/><p>Value: {{value||'—'}}</p><button v-if="example==='ChatComposerInputControlledInput'" @click="value='Please review the launch brief'">Set value from parent</button><button v-else-if="example==='ChatComposerInputDisabled'" disabled>Disabled input</button><p v-else-if="example==='ChatComposerInputShowcase'">Enter @ or / to search people and commands.</p></section></template>
<style scoped>.input-demo{display:grid;gap:.75rem;max-width:38rem;padding:1rem}.input-demo p{font-size:.875rem;opacity:.75}</style>
