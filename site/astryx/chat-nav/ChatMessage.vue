<script setup lang="ts">
import { ref } from 'vue'
import { SChatMessage, SChatMessageBubble } from '../../../src'
const props = defineProps<{ example: string }>()
const liked = ref(false)
const retryCount = ref(0)
const reactions = [{ emoji: '👍', count: 2, selected: false }, { emoji: '🎉', count: 1, selected: false }]
</script>
<template>
  <section class="chat-preview">
    <template v-if="example === 'ChatMessageShowcase'"><SChatMessage message-role="user" author="Maya" time="10:42 AM" source="Can you summarize the release notes?" /><SChatMessage message-role="assistant" author="Astra" time="10:42 AM" source="The release improves navigation, adds chat reactions, and fixes keyboard focus in dialogs." format="markdown" show-avatar :reactions="reactions" @toggle-reaction="liked = !liked" /><p>Reaction selected: {{ liked }}</p></template>
    <template v-else-if="example === 'ChatMessageAvatarName'"><SChatMessage message-role="assistant" author="Design assistant" avatar-initials="DA" time="Just now" source="I found three useful references for your project." show-avatar /></template>
    <template v-else-if="example === 'ChatMessageGhost'"><SChatMessage message-role="assistant" author="Astra" source="This response uses a quiet, unboxed assistant style." :bubble="false" /></template>
    <template v-else><SChatMessage message-role="assistant" author="Astra" source="Here are two grouped thoughts in one assistant turn." ><template #bubbles><SChatMessageBubble group="first">Start with a concise overview.</SChatMessageBubble><SChatMessageBubble group="last">Then list the details and next steps.</SChatMessageBubble></template></SChatMessage></template>
  </section>
</template>
<style scoped>.chat-preview{display:grid;gap:1rem;max-width:44rem;padding:1rem}</style>
