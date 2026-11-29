<script setup lang="ts">
/** 移植上游 apps/docsite/src/components/docs/ProseBlock.tsx。 */
import {Text} from '@syntrofic/core/Text';
import {InlineMarkdown} from './InlineMarkdown';

defineProps<{text: string}>();
</script>

<template>
  <Text as="p" display="block" class="docs-prose">
    <InlineMarkdown :text="text" />
  </Text>
</template>
