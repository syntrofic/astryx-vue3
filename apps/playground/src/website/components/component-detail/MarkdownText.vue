<script setup lang="ts">
import {computed} from 'vue';
import {Markdown} from '@syntrofic/core/Markdown';
import {Text} from '@syntrofic/core/Text';

const props = withDefaults(defineProps<{
  children?: string;
  type?: 'body' | 'large' | 'supporting' | 'code';
  weight?: string;
  color?: string;
}>(), {
  children: '',
  type: 'body',
});
const paragraphs = computed(() => props.children.split(/\n\s*\n/g).map(part => part.trim()).filter(Boolean));
</script>

<template>
  <div class="cd-markdown-text">
    <Text
      v-for="(paragraph, index) in paragraphs"
      :key="index"
      :as="type === 'code' ? 'span' : 'p'"
      :type="type"
      :weight="weight"
      :color="color"
      display="block">
      <Markdown :children="paragraph" display="inline" autolink="gfm" />
    </Text>
  </div>
</template>

<style scoped>
.cd-markdown-text {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  max-width: 100%;
  min-width: 0;
}
.cd-markdown-text :deep(p) {
  margin: 0;
}
.cd-markdown-text :deep(code) {
  font-family: var(--font-family-code);
}
</style>
