<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {defineComponent, nextTick, onBeforeUnmount, onErrorCaptured, onMounted, shallowRef, useTemplateRef, watch, watchEffect, type VNodeChild} from 'vue';
import {mergeRefs, toStyle} from '@syntrofic/core/utils';
import {pluginsOf} from './markdownExtensions';
import type {RichTextViewProps} from './RichTextView.types';
import RichTextViewSurface from './internal/RichTextViewSurface.vue';

defineOptions({name: 'RichTextView', inheritAttrs: false});
const props = defineProps<RichTextViewProps>();
const root = useTemplateRef<HTMLDivElement>('root');
defineExpose({el: root});
watch([root, () => props.containerRef], ([element, target], _previous, cleanup) => {
  if (!element || !target) return;
  const detach = mergeRefs(target)(element);
  if (detach) cleanup(detach);
}, {flush: 'post'});
// Reject unsupported configuration separately from stored state errors.
const adoptedPlugins = shallowRef<ReturnType<typeof pluginsOf>>([]);
watchEffect(() => { adoptedPlugins.value = pluginsOf(props.markdownExtensions ?? [], []); });
const failure = shallowRef<Error>();
const RenderNode = defineComponent((nodeProps: {node?: VNodeChild}) => () => nodeProps.node, {props: ['node']});

watch(() => props.value, value => {
  // Validate during setup too, so an invalid persisted value immediately
  // renders the fallback in SSR and never constructs a Lexical editor.
  try {
    JSON.parse(value);
    failure.value = undefined;
  } catch (error) {
    failure.value = asError(error);
  }
}, {immediate: true, flush: 'sync'});

let lastReported: Error | undefined;
let mounted = false;
function reportFailure() {
  const error = failure.value;
  if (!mounted || !error || error === lastReported) return;
  lastReported = error;
  props.onParseError?.(error);
}
onMounted(() => {
  mounted = true;
  void nextTick(reportFailure);
});
onBeforeUnmount(() => { mounted = false; });
watch(failure, reportFailure, {flush: 'post'});

function asError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}
function fail(error: unknown) {
  if (!failure.value) failure.value = asError(error);
}
onErrorCaptured(error => {
  // The caller's fallback is outside the Lexical error-handling path.
  if (failure.value) return;
  fail(error);
  return false;
});
</script>

<template>
  <div
    ref="root"
    v-bind="$attrs"
    class="astryx-richtext-view"
    :class="className"
    :style="[toStyle(xstyle), style]">
    <template v-if="failure">
      <slot name="error-fallback"><RenderNode :node="errorFallback" /></slot>
    </template>
    <RichTextViewSurface
      v-else
      :value="value"
      :nodes="nodes"
      :adopted-plugins="adoptedPlugins"
      :code-languages="codeLanguages"
      :namespace="namespace"
      :plugins="plugins"
      :onError="fail">
      <slot name="plugins"><slot /></slot>
    </RichTextViewSurface>
  </div>
</template>

<style>
.astryx-richtext-view {
  --_richtext-document-direction: ltr;
  position: relative;
  width: 100%;
  font-family: var(--font-family-body);
  font-size: var(--text-body-size);
  line-height: var(--text-body-leading);
  color: var(--color-text-primary);
}

.astryx-richtext-view:dir(rtl) {
  --_richtext-document-direction: rtl;
}
</style>
