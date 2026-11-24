<script setup lang="ts">
import { SChatTokenizedText } from '../../../src'
defineProps<{example:string}>()
const entities=[{value:'@Maya Chen',label:'Maya Chen',tone:'info'},{value:'#launch-plan',label:'launch-plan',tone:'success'}]
</script>
<template><section class="token-preview">
 <SChatTokenizedText v-if="example==='ChatTokenizedTextShowcase'" text="I assigned @Maya Chen to #launch-plan for the first draft." :tokens="entities"/>
 <SChatTokenizedText v-else-if="example==='ChatTokenizedTextBasic'" text="Hi @Maya Chen, please review the #launch-plan." :tokens="entities"/>
 <SChatTokenizedText v-else text="Mention @Maya Chen or open #launch-plan to see the colored entity tokens." :tokens="entities.map((token,i)=>({...token,tone:i?'warning':'info'}))"/>
</section></template>
<style scoped>.token-preview{padding:1.25rem;max-width:40rem;line-height:1.8}</style>
