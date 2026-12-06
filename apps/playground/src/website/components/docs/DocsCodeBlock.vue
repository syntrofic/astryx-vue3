<script setup lang="ts">
/**
 * 文档代码块 —— 移植上游 apps/docsite/src/components/docs/CodeBlock.tsx
 * （CodeExampleBlock 剥版权头 + label supporting 文本 + copy 按钮 + 折行）。
 */
import {computed} from 'vue';
import {VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {vPortStems} from './portStem';

const META_COPYRIGHT_HEADER_RE =
  /^(\uFEFF?(?:#![^\r\n]*(?:\r?\n))?)\/\/ Copyright \(c\) Meta Platforms, Inc\. and affiliates\.\r?\n(?:\r?\n)*/;

const props = withDefaults(defineProps<{
  lang?: string;
  code: string;
  label?: string;
}>(), {lang: 'text', label: undefined});

const stripped = computed(() => props.code.replace(META_COPYRIGHT_HEADER_RE, '$1'));
</script>

<template>
  <VStack v-port-stems :gap="1" class="docs-code-block">
    <Text v-if="label" type="supporting" color="secondary">{{ label }}</Text>
    <!-- key: v-port-stems splits line text nodes; remount instead of patching them. -->
    <CodeBlock
      :key="stripped"
      :code="stripped"
      :language="lang"
      :has-copy-button="true"
      :is-wrapped="true"
      width="100%" />
  </VStack>
</template>

<style scoped>
.docs-code-block {
  width: 100%;
}
</style>
