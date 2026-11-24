<script setup lang="ts">
import { SChatMessageBubble, SChatMessageMetadata } from '../../../src'
defineProps<{ example: string }>()
</script>
<template><section class="bubble-grid">
  <template v-if="example==='ChatMessageBubbleShowcase'"><SChatMessageBubble name="Astra" width="min(30rem, 90%)">I can help you plan the launch. What is your target date?<template #metadata><SChatMessageMetadata timestamp="10:42 AM" status="delivered" /></template></SChatMessageBubble><SChatMessageBubble variant="ghost" name="You" width="min(25rem, 82%)">Next Thursday, with a short checklist.</SChatMessageBubble></template>
  <template v-else-if="example==='ChatMessageBubbleVariants'"><SChatMessageBubble>Filled bubble for a standard message.</SChatMessageBubble><SChatMessageBubble variant="ghost">Ghost bubble for a lighter visual treatment.</SChatMessageBubble></template>
  <template v-else-if="example==='ChatMessageBubbleGrouping'"><SChatMessageBubble group="first">The first message in a grouped response.</SChatMessageBubble><SChatMessageBubble group="middle">A continued thought keeps the group connected.</SChatMessageBubble><SChatMessageBubble group="last">The final bubble closes the group.</SChatMessageBubble></template>
  <template v-else-if="example==='ChatMessageBubbleDensity'"><SChatMessageBubble width="17rem">A compact response with a narrow measure.</SChatMessageBubble><SChatMessageBubble width="32rem">A wider response has more room for longer explanatory content and links.</SChatMessageBubble></template>
  <template v-else-if="example==='ChatMessageBubbleMetadata'"><SChatMessageBubble name="Astra">The updated draft is ready.<template #metadata><SChatMessageMetadata timestamp="Edited · 10:51 AM" status="read" /></template></SChatMessageBubble></template>
  <SChatMessageBubble v-else name="Astra">Custom content can include <strong>emphasis</strong>, a link, and a short list.<ul><li>Clear next step</li><li>Owner and due date</li></ul></SChatMessageBubble>
</section></template>
<style scoped>.bubble-grid{display:grid;gap:.55rem;max-width:42rem;padding:1rem;align-content:start}</style>
