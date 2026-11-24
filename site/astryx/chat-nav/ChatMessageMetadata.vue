<script setup lang="ts">
import { ref } from 'vue'
import { SChatMessageMetadata } from '../../../src'
defineProps<{example:string}>()
const status=ref<'sending'|'sent'|'delivered'|'read'|'error'>('sent')
</script>
<template><section class="metadata-demo">
 <SChatMessageMetadata v-if="example==='ChatMessageMetadataShowcase'" timestamp="10:42 AM" status="read" sender="user"><template #footer>Edited</template></SChatMessageMetadata>
 <SChatMessageMetadata v-else-if="example==='ChatMessageMetadataTimestamp'" timestamp="Yesterday, 4:18 PM" datetime="2026-11-23T16:18:00"/>
 <SChatMessageMetadata v-else-if="example==='ChatMessageMetadataStatus'" :status="status" sender="user"/>
 <SChatMessageMetadata v-else timestamp="10:42 AM" status="delivered" sender="user"><template #footer>Delivered to Maya</template></SChatMessageMetadata>
 <button v-if="example==='ChatMessageMetadataStatus'" @click="status=status==='sent'?'delivered':status==='delivered'?'read':status==='read'?'error':'sent'">Cycle delivery status ({{status}})</button>
</section></template>
<style scoped>.metadata-demo{padding:1.25rem;display:grid;gap:1rem;justify-items:start}</style>
