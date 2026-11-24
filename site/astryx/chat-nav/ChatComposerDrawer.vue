<script setup lang="ts">
import { ref } from 'vue'
import { SChatComposerDrawer } from '../../../src'
defineProps<{example:string}>()
const collapsed=ref(false);const feedback=ref('')
</script>
<template><section class="drawer-demo"><SChatComposerDrawer v-if="example==='ChatComposerDrawerAttachments'" label="Attachments" :count="2" v-model:collapsed="collapsed"><ul><li>Q4-planning.pdf · 2.4 MB</li><li>launch-brief.docx · 810 KB</li></ul></SChatComposerDrawer><SChatComposerDrawer v-else-if="example==='ChatComposerDrawerWithProgress'" label="Research progress" :count="3"><ol><li>Search docs · complete</li><li>Read pricing page · complete</li><li>Draft summary · in progress</li></ol></SChatComposerDrawer><SChatComposerDrawer v-else-if="example==='ChatComposerDrawerFeedback'" label="Answer feedback" :count="1"><p>Was this answer useful?</p><button @click="feedback='Thanks for your feedback.'">👍 Helpful</button> <button @click="feedback='We’ll use this to improve.'">👎 Not helpful</button><p>{{feedback}}</p></SChatComposerDrawer><SChatComposerDrawer v-else-if="example==='ChatComposerDrawerCollapsible'" label="Context" :count="4" v-model:collapsed="collapsed"><p>Four sources are included in this response.</p></SChatComposerDrawer><SChatComposerDrawer v-else><p>Supporting details stay grouped below the main prompt.</p></SChatComposerDrawer></section></template>
<style scoped>.drawer-demo{padding:1rem;max-width:38rem}.drawer-demo ul,.drawer-demo ol{padding:0 1.5rem}</style>
