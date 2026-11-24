<script setup lang="ts">
import { ref } from 'vue'
import { SAppLayout, SNavbar, SSideNavItem, SSideNavSection, SSideNavHeading } from '../../../src'
defineProps<{example:string}>()
const page=ref('Dashboard')
const links=[{id:'home',label:'Home',href:'#home'},{id:'products',label:'Products',href:'#products'},{id:'docs',label:'Docs',href:'#docs'}]
</script>
<template><SAppLayout class="shell" :sidebar-mode="example==='AppShellContentOnly'?'none':'rail'" :variant="example==='AppShellWithBanner'?'inset':'default'" :default-sidebar-open="example!=='AppShellSideNavOnly'" :mobile-nav="example==='AppShellMobileHookUsage'?false:undefined" :content-padding="'lg'">
  <template v-if="['AppShellTopNavOnly','AppShellTopNavWithSideNav','AppShellWithBanner'].includes(example)" #navbar><SNavbar brand="App Shell" :items="links" default-current="home" /></template>
  <template v-if="example!=='AppShellContentOnly'&&example!=='AppShellTopNavOnly'" #sidebar><SSideNavHeading heading="App Shell"/><SSideNavSection title="Main"><SSideNavItem v-for="name in ['Dashboard','Analytics','Projects','Team','Settings']" :key="name" :label="name" :current="page===name" @activate="page=name"/></SSideNavSection></template>
  <template v-if="example==='AppShellWithBanner'" #banner><div class="banner">System maintenance scheduled tonight at 10pm UTC. <button @click="$event.currentTarget?.parentElement?.remove()">Dismiss</button></div></template>
  <template #default="{toggleSidebar}"><article><h2>{{example==='AppShellContentOnly'?'Page Content':page}}</h2><p>{{example==='AppShellMobileHookUsage'?'Use the shell navigation control to open the responsive workspace menu.':'A responsive workspace layout keeps navigation and page content together.'}}</p><button v-if="example==='AppShellMobileHookUsage'" @click="toggleSidebar">Toggle navigation</button><button v-else @click="page=page==='Dashboard'?'Projects':'Dashboard'">Switch page</button></article></template>
</SAppLayout></template>
<style scoped>.shell{height:24rem;min-height:20rem;border:1px solid var(--sy-color-border,#ddd);border-radius:.75rem;overflow:hidden}.shell article{padding:1.5rem}.shell h2{margin:0 0 .5rem}.banner{padding:.8rem 1rem;background:var(--sy-color-info-subtle,#eaf4ff)}.banner button{margin-left:1rem}</style>
