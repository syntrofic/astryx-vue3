<script setup lang="ts">
import {computed} from 'vue';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {stripCodeExampleCopyrightHeader} from '../../data/componentLibrary';

const props = withDefaults(defineProps<{
  code: string;
  language?: string;
  width?: string;
  hasCopyButton?: boolean;
  isWrapped?: boolean;
  container?: 'card' | 'section';
  maxHeight?: number | string;
  size?: 'sm' | 'md';
}>(), {
  language: 'plaintext',
  hasCopyButton: false,
  isWrapped: false,
  container: 'card',
  size: 'md',
});
const code = computed(() => stripCodeExampleCopyrightHeader(props.code));
</script>

<template>
  <CodeBlock
    class="cd-code-block"
    :code="code"
    :language="language"
    :width="width ?? '100%'"
    :has-copy-button="hasCopyButton"
    :is-wrapped="isWrapped"
    :container="container"
    :max-height="maxHeight"
    :size="size" />
</template>

<style scoped>
.cd-code-block {
  max-width: 100%;
}
</style>
