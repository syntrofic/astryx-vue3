<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file MonacoEditor.vue
 * @input v-model code buffer, site light/dark mode
 * @output Monaco editor surface (self-hosted workers, github themes)
 * @position Playground left panel — the Code tab's editor.
 *
 * The editor instance is created once and kept mounted across tab switches
 * (the parent hides rather than unmounts). Model changes flow outward via
 * `update:modelValue`; inward updates are applied without moving the cursor.
 */
import {onBeforeUnmount, onMounted, ref, watch} from 'vue';
import {
  configureMonacoEnvironment,
  EDITOR_LANGUAGE,
  EDITOR_OPTIONS,
  type MonacoEditor,
} from './monacoSetup';

const props = defineProps<{
  modelValue: string;
  mode: 'light' | 'dark';
}>();
const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
  (e: 'mounted', editor: MonacoEditor): void;
}>();

const host = ref<HTMLDivElement | null>(null);
let editor: MonacoEditor | null = null;
let applyingExternal = false;

onMounted(() => {
  const monaco = configureMonacoEnvironment();
  if (!host.value) {
    return;
  }
  editor = monaco.editor.create(host.value, {
    ...EDITOR_OPTIONS,
    value: props.modelValue,
    language: EDITOR_LANGUAGE,
    theme: props.mode === 'dark' ? 'github-dark' : 'github-light',
  });
  editor.onDidChangeModelContent(() => {
    if (applyingExternal) {
      return;
    }
    emit('update:modelValue', editor?.getValue() ?? '');
  });
  emit('mounted', editor);
});

onBeforeUnmount(() => {
  editor?.dispose();
  editor = null;
});

watch(
  () => props.modelValue,
  value => {
    if (editor && editor.getValue() !== value) {
      // External replaces are wholesale (template seeds, share-URL state):
      // typing never reaches this branch because the values already match.
      applyingExternal = true;
      editor.setValue(value);
      applyingExternal = false;
    }
  },
);

watch(
  () => props.mode,
  mode => {
    configureMonacoEnvironment().editor.setTheme(
      mode === 'dark' ? 'github-dark' : 'github-light',
    );
  },
);

defineExpose({
  focus: () => editor?.focus(),
  format: () => editor?.getAction('editor.action.formatDocument')?.run(),
  editor: () => editor,
});
</script>

<template>
  <div ref="host" class="pg-monaco-host" />
</template>

<style scoped>
.pg-monaco-host {
  flex: 1;
  min-height: 0;
  width: 100%;
}
</style>
