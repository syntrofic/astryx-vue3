<script setup lang="ts">
import { ref } from 'vue'
import { SMenu, SMenuItem, SNavIcon, SSideNavHeading } from '../../../src'
defineProps<{example:string}>()
const chosen=ref('Acme Platform')
</script>
<template><section class="nav-examples">
  <div v-if="example==='NavHeadingMenuShowcase'" class="heading-demo"><SSideNavHeading :heading="chosen" icon="grid" menu-label="Switch workspace"><template #menu><SMenu menu-label="Choose workspace"><SMenuItem label="Dashboard" @select="chosen='Dashboard'"/><SMenuItem label="Analytics" @select="chosen='Analytics'"/><SMenuItem label="Settings" @select="chosen='Settings'"/></SMenu></template></SSideNavHeading><p>Active workspace: {{chosen}}</p></div>
  <div v-else class="icon-row"><SNavIcon icon="search"/><SNavIcon icon="calendar"/><SNavIcon v-if="example==='NavIconShowcase'" icon="wrench"/><span>Navigation icons use a consistent 20px visual frame.</span></div>
</section></template>
<style scoped>.nav-examples{padding:1rem}.heading-demo{display:grid;gap:1rem;max-width:20rem}.icon-row{display:flex;align-items:center;gap:1rem;min-height:3rem}.icon-row>span{margin-left:.5rem;opacity:.75}</style>
