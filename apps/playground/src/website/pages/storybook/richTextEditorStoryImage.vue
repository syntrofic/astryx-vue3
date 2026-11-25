<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef, watch} from 'vue';
import {Button, Text} from '@syntrofic/core';
import {
  $createNodeSelection, $getNodeByKey, $getSelection, $isNodeSelection, $setSelection,
  CLICK_COMMAND, COMMAND_PRIORITY_LOW, COMMAND_PRIORITY_NORMAL, DRAGSTART_COMMAND, KEY_ENTER_COMMAND, KEY_ESCAPE_COMMAND,
  type LexicalEditor, type NodeKey,
} from 'lexical';
import {$isImageNode} from './richTextEditorImageStory';

const props = defineProps<{editor: LexicalEditor; nodeKey: NodeKey; src: string; altText: string; width: number | null}>();
const image = shallowRef<HTMLImageElement>();
const actions = shallowRef<HTMLElement>();
const selected = ref(false);
const editable = ref(props.editor.isEditable());
const failed = ref(false);
const draftWidth = ref<number>();
const active = computed(() => selected.value && editable.value);
const displayWidth = computed(() => {
  const value = draftWidth.value ?? props.width;
  return value == null ? undefined : `${value}px`;
});
watch(() => props.src, () => { failed.value = false; });

let stopDrag: (() => void) | undefined;
let releases: (() => void)[] = [];
function readSelection() {
  const selection = $getSelection();
  selected.value = $isNodeSelection(selection) && selection.has(props.nodeKey);
}
function select(extend: boolean) {
  const previous = $getSelection();
  const selection = extend && $isNodeSelection(previous) ? previous : $createNodeSelection();
  if (extend && selection.has(props.nodeKey)) selection.delete(props.nodeKey);
  else selection.add(props.nodeKey);
  $setSelection(selection);
}
onMounted(() => {
  const {editor} = props;
  editor.getEditorState().read(readSelection);
  releases = [
    editor.registerEditableListener(value => {editable.value = value;}),
    editor.registerUpdateListener(({editorState}) => editorState.read(readSelection)),
    editor.registerCommand(CLICK_COMMAND, event => {
      if (!editable.value || event.target !== image.value) return false;
      select(event.shiftKey);
      return true;
    }, COMMAND_PRIORITY_LOW),
    editor.registerCommand(DRAGSTART_COMMAND, event => {
      if (event.target !== image.value) return false;
      event.preventDefault();
      return true;
    }, COMMAND_PRIORITY_LOW),
    editor.registerCommand(KEY_ENTER_COMMAND, event => {
      const selection = $getSelection();
      const button = actions.value?.querySelector('button');
      if (!$isNodeSelection(selection) || selection.getNodes().length !== 1 || !selection.has(props.nodeKey)
        || !button || (event?.target instanceof Node && actions.value?.contains(event.target))) return false;
      event?.preventDefault();
      button.focus();
      return true;
    }, COMMAND_PRIORITY_LOW),
    editor.registerCommand(KEY_ESCAPE_COMMAND, event => {
      if (!(event.target instanceof Node) || !actions.value?.contains(event.target)) return false;
      event.preventDefault();
      select(false);
      editor.getRootElement()?.focus();
      return true;
    }, COMMAND_PRIORITY_NORMAL),
  ];
});
onBeforeUnmount(() => {
  stopDrag?.();
  releases.forEach(dispose => dispose());
});

function writeWidth(width: number | null) {
  props.editor.update(() => {
    const node = $getNodeByKey(props.nodeKey);
    if ($isImageNode(node)) node.setWidth(width == null ? null : Math.round(width));
  });
}
function scale(factor: number) {
  const width = image.value?.getBoundingClientRect().width;
  if (width) writeWidth(Math.max(48, width * factor));
}
function remove() {
  props.editor.update(() => {$getNodeByKey(props.nodeKey)?.remove();});
  props.editor.focus();
}
function resize(event: PointerEvent) {
  event.preventDefault();
  event.stopPropagation();
  const handle = event.currentTarget as HTMLElement;
  const startWidth = image.value?.getBoundingClientRect().width;
  if (!startWidth) return;
  const pointer = event.pointerId;
  const direction = getComputedStyle(handle).direction === 'rtl' ? -1 : 1;
  const widthAt = (x: number) => Math.max(48, startWidth + (x - event.clientX) * direction);
  function move(next: PointerEvent) { if (next.pointerId === pointer) draftWidth.value = widthAt(next.clientX); }
  function end(next: PointerEvent) {
    if (next.pointerId !== pointer) return;
    if (next.type === 'pointerup') writeWidth(widthAt(next.clientX));
    stopDrag?.();
  }
  stopDrag?.();
  handle.setPointerCapture(pointer);
  handle.addEventListener('pointermove', move);
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
  stopDrag = () => {
    handle.removeEventListener('pointermove', move);
    handle.removeEventListener('pointerup', end);
    handle.removeEventListener('pointercancel', end);
    if (handle.hasPointerCapture(pointer)) handle.releasePointerCapture(pointer);
    draftWidth.value = undefined;
    stopDrag = undefined;
  };
}
</script>

<template>
  <span v-if="failed" class="rich-text-story-image-broken" data-playground-image="broken">
    <Text type="supporting">{{ altText ? `This image could not be loaded: ${altText}` : 'This image could not be loaded.' }}</Text>
    <Button v-if="editable" size="sm" label="Remove image" @click="remove" />
  </span>
  <span v-else data-playground-image>
    <span class="rich-text-story-image-figure">
      <img ref="image" :src="src" :alt="altText" :style="{width: displayWidth}" draggable="false"
        :class="{'rich-text-story-image-selected': active}" @error="failed = true" />
      <span v-if="active" aria-hidden="true" class="rich-text-story-image-handle"
        data-playground-image-handle @pointerdown="resize" />
    </span>
    <span v-if="active" ref="actions" class="rich-text-story-image-controls" data-playground-image-actions>
      <Button size="sm" label="Smaller" @click="scale(0.8)" />
      <Button size="sm" label="Larger" @click="scale(1.25)" />
      <Button size="sm" label="Reset size" @click="writeWidth(null)" />
      <Button size="sm" variant="destructive" label="Remove image" @click="remove" />
    </span>
  </span>
</template>

<style>
.rich-text-story-image-host {display: inline-block; max-width: 100%; vertical-align: bottom; margin-block: var(--spacing-1);}
.rich-text-story-image-figure {display: inline-block; position: relative; max-width: 100%; line-height: 0;}
.rich-text-story-image-figure img {display: block; max-width: 100%; height: auto;}
.rich-text-story-image-selected {outline: var(--focus-outline-width) var(--focus-outline-style) var(--focus-outline-color); outline-offset: var(--focus-outline-offset);}
.rich-text-story-image-handle {position: absolute; inset-inline-end: 0; inset-block-end: 0; width: 0.875rem; height: 0.875rem; background: var(--color-accent); border-radius: var(--radius-inner); cursor: nwse-resize; touch-action: none;}
.rich-text-story-image-handle:dir(rtl) {cursor: nesw-resize;}
.rich-text-story-image-controls {display: flex; flex-wrap: wrap; gap: var(--spacing-1); margin-block-start: var(--spacing-1); line-height: normal;}
.rich-text-story-image-broken {
  display: inline-flex; align-items: center; gap: var(--spacing-2); padding: var(--spacing-3);
  border: 1px dashed var(--color-border-emphasized); border-radius: var(--radius-container);
  background: var(--color-background-muted); line-height: normal;
}
</style>
