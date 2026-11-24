<script setup lang="ts">
import { SChatConversation, SChatMessage, SChatSystemMessage } from '../../../src'
defineProps<{example:string}>()
const messages=[{role:'system',text:'Today · Project launch'},{role:'user',text:'What is left before we publish?'},{role:'assistant',text:'The landing page is approved. We still need the final accessibility pass and the announcement copy.'},{role:'assistant',text:'I can draft the announcement while the review runs.'}]
</script>
<template><div class="list-demo"><SChatConversation :density="example==='ChatMessageListDensity'?'compact':'spacious'" height="22rem"><template v-for="(item,i) in messages" :key="i"><SChatSystemMessage v-if="item.role==='system'" :text="item.text" variant="divider"/><SChatMessage v-else :message-role="item.role as 'user'|'assistant'" :author="item.role==='user'?'You':'Astra'" :source="item.text" :time="example==='ChatMessageListFullFeatured'?`10:${42+i} AM`:undefined" :show-avatar="example==='ChatMessageListFullFeatured'"/></template><template v-if="example==='ChatMessageListFullFeatured'" #composer><div class="composer">Reply to Astra · Enter to send</div></template></SChatConversation></div></template>
<style scoped>.list-demo{padding:1rem;max-width:46rem}.composer{padding:.75rem;border-top:1px solid var(--sy-color-border,#ddd);opacity:.7}</style>
