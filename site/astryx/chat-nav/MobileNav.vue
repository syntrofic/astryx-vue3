<script setup lang="ts">
import { ref } from 'vue'
import { SMobileNav, SMobileNavToggle } from '../../../src'
defineProps<{example:string}>()
const open=ref(false);const chosen=ref('Home')
const links=[{id:'home',label:'Home',href:'#home'},{id:'projects',label:'Projects',href:'#projects'},{id:'team',label:'Team',href:'#team'},{id:'settings',label:'Settings',href:'#settings'}]
</script>
<template><section class="mobile-preview"><SMobileNavToggle v-model:open="open" label="Open navigation"/><SMobileNav v-model:open="open" :title="example==='MobileNavWithoutTitleMobileNav'?undefined:'Workspace navigation'" :label="example==='MobileNavWithoutTitleMobileNav'?'Workspace navigation':undefined" :side="example==='MobileNavEndSideMobileNav'?'end':'start'" :items="links" current-id="home" @activate="chosen=$event.label"/><p>Selected: {{chosen}}</p><p>Open the menu to browse workspace sections.</p></section></template>
<style scoped>.mobile-preview{padding:1.5rem;min-height:12rem;display:grid;justify-items:start;align-content:start;gap:1rem}</style>
