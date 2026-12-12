<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {shallowRef, watch} from 'vue';
import {$getNodeByKey, type NodeKey} from 'lexical';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {useClipboard} from '@syntrofic/core/composables';
import {useTranslator} from '@syntrofic/core/i18n';
import {observeResize} from '@syntrofic/core/utils';
import {useRichTextEditor} from '../editorContext';

const props = defineProps<{
  blockKey: NodeKey;
  element: HTMLElement;
  language: string | null;
  label?: string;
  direction: 'ltr' | 'rtl';
  top: number;
  left: number;
  width: number;
}>();

const header = shallowRef<HTMLDivElement>();
const title = shallowRef<HTMLSpanElement>();
const editor = useRichTextEditor();
const t = useTranslator();
const {copy, isCopied} = useClipboard({announce: () => t('@astryx.codeBlock.copied')});
function copyCode() {
  const value = editor.getEditorState().read(() => $getNodeByKey(props.blockKey)?.getTextContent() ?? '');
  void copy(value);
}

const heightProperty = '--_richtext-code-header-block-size';
const widthProperty = '--_richtext-code-header-inline-size';
let canvas: CanvasRenderingContext2D | null | undefined;
watch([header, title, () => props.element, () => props.label], ([row, text, block], _, cleanup) => {
  if (!row || !text) return;
  function measure() {
    if (!row || !text) return;
    const height = `${row.offsetHeight}px`;
    if (block.style.getPropertyValue(heightProperty) !== height) block.style.setProperty(heightProperty, height);
    if (canvas === undefined) canvas = document.createElement('canvas').getContext('2d');
    if (!canvas) return;
    const style = getComputedStyle(text);
    if (!style.fontSize || !style.fontFamily) return;
    canvas.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].filter(Boolean).join(' ');
    const value = text.textContent ?? '';
    const labelWidth = canvas.measureText(value).width + (parseFloat(style.letterSpacing) || 0) * value.length;
    const rowStyle = getComputedStyle(row);
    const controls = [...row.children].filter(child => child !== text && !child.matches('[popover], template, dialog'));
    const inset = (parseFloat(rowStyle.paddingInlineStart) || 0) + (parseFloat(rowStyle.paddingInlineEnd) || 0);
    const gap = (parseFloat(rowStyle.columnGap) || 0) * controls.length;
    const width = `${Math.ceil(inset + gap + labelWidth + block.offsetWidth - block.clientWidth
      + controls.reduce((sum, child) => sum + (child as HTMLElement).offsetWidth, 0))}px`;
    if (block.style.getPropertyValue(widthProperty) !== width) block.style.setProperty(widthProperty, width);
  }
  const stop = observeResize(row, measure);
  cleanup(() => {
    stop();
    block.style.removeProperty(heightProperty);
    block.style.removeProperty(widthProperty);
  });
}, {flush: 'post'});
</script>

<template>
  <div ref="header" data-richtext-code-header :dir="direction"
    class="astryx-richtext-view__code-header"
    :class="{'astryx-richtext-view__code-header--corner': !language}"
    :style="{top: top + 'px', left: left + 'px', width: width + 'px'}">
    <span v-if="language" ref="title" class="astryx-richtext-view__code-title">{{ label ?? language }}</span>
    <IconButton
      class="astryx-richtext-view__code-copy"
      size="sm" variant="ghost" :icon="null"
      :tooltip="t('@astryx.codeBlock.copyCode')"
      :label="t(isCopied ? '@astryx.codeBlock.copied' : '@astryx.codeBlock.copyCode')"
      @click="copyCode">
      <template #icon><Icon :icon="isCopied ? 'check' : 'copy'" size="sm" color="inherit" /></template>
    </IconButton>
  </div>
</template>

<style>
.astryx-richtext-view__code-header {
  position: absolute;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-2) var(--spacing-4);
}

.astryx-richtext-view__code-header--corner {
  justify-content: flex-end;
  padding: var(--spacing-2);
  pointer-events: none;
}

.astryx-richtext-view__code-copy {
  pointer-events: auto;
  color: var(--color-syntax-comment);
}

.astryx-richtext-view__code-title {
  font: var(--font-weight-medium) var(--text-supporting-size)/var(--text-supporting-leading) var(--font-family-code);
  color: var(--color-syntax-comment);
  min-width: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
