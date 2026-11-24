<script setup lang="ts">
import { ref } from 'vue'
import { SNavbar } from '../../../src'
defineProps<{ example:string }>()
const current=ref('overview')
const items=[{id:'overview',label:'Overview',href:'#overview'},{id:'product',label:'Product',href:'#product',children:[{id:'features',label:'Features',href:'#features'},{id:'integrations',label:'Integrations',href:'#integrations'}]},{id:'resources',label:'Resources',href:'#resources'},{id:'pricing',label:'Pricing',href:'#pricing'}]
</script>
<template><div class="nav-preview">
  <SNavbar v-if="example==='TopNavShowcase'" brand="Northstar" :items="items" v-model="current" />
  <SNavbar v-else-if="example==='TopNavWithLogo'" brand="Fieldnotes" brand-description="Ideas for teams" brand-icon="✦" :items="items" v-model="current" />
  <SNavbar v-else-if="example==='TopNavCenteredNavigation'" brand="Atlas" centered :items="items" v-model="current" />
  <SNavbar v-else-if="example==='TopNavEnterpriseDashboard'" brand="Acme Cloud" :items="[{id:'overview',label:'Overview'},{id:'projects',label:'Projects'},{id:'reports',label:'Reports'},{id:'settings',label:'Settings'}]" default-current="projects" />
  <SNavbar v-else-if="example==='TopNavMultipleDropdowns'" brand="Studio" :items="[{id:'work',label:'Work',children:[{id:'case-studies',label:'Case studies'},{id:'clients',label:'Clients'}]},{id:'company',label:'Company',children:[{id:'about',label:'About'},{id:'careers',label:'Careers'}]}]" />
  <SNavbar v-else-if="example==='TopNavHoverMenu'" brand="Explore" :items="items" default-menu-open />
  <SNavbar v-else brand="Launchpad" :items="items" position="sticky" />
  <main><h2>{{ current === 'overview' ? 'Welcome to the workspace' : `Viewing ${current}` }}</h2><p>Choose a navigation item to update the active section.</p></main>
</div></template>
<style scoped>.nav-preview{min-height:18rem}.nav-preview main{padding:2rem 1.25rem;color:var(--sy-color-text,inherit)}.nav-preview h2{margin:0 0 .5rem}</style>
