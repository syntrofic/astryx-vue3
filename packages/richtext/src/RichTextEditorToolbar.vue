<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, h, onScopeDispose, ref, useSlots, useTemplateRef, type VNode} from 'vue';
import {
  $createParagraphNode, $createTextNode, $getSelection, $isNodeSelection, $isRangeSelection, $setSelection,
  CAN_REDO_COMMAND, CAN_UNDO_COMMAND, COMMAND_PRIORITY_CRITICAL, COMMAND_PRIORITY_NORMAL, IS_APPLE,
  KEY_DOWN_COMMAND, REDO_COMMAND, SELECTION_CHANGE_COMMAND, UNDO_COMMAND, isExactShortcutMatch, type RangeSelection,
} from 'lexical';
import {$createLinkNode, $isLinkNode, TOGGLE_LINK_COMMAND} from '@lexical/link';
import {$isListNode, INSERT_ORDERED_LIST_COMMAND, INSERT_UNORDERED_LIST_COMMAND, ListNode} from '@lexical/list';
import {$createHeadingNode, $createQuoteNode, $isHeadingNode, $isQuoteNode} from '@lexical/rich-text';
import {$setBlocksType} from '@lexical/selection';
import {$getNearestNodeOfType, mergeRegister} from '@lexical/utils';
import {Divider} from '@syntrofic/core/Divider';
import {HStack, StackItem} from '@syntrofic/core/Stack';
import {Icon} from '@syntrofic/core/Icon';
import {IconButton} from '@syntrofic/core/IconButton';
import {Popover} from '@syntrofic/core/Layer';
import {Selector} from '@syntrofic/core/Selector';
import {TextInput} from '@syntrofic/core/TextInput';
import {ToggleButton} from '@syntrofic/core/ToggleButton';
import {Toolbar} from '@syntrofic/core/Toolbar';
import {useDirection, useTranslator} from '@syntrofic/core/i18n';
import {isImeKeyEvent} from '@syntrofic/core/utils';
import {useRichTextEditor} from './editorContext';
import {toLinkHref} from './linkEditing';
import {NEW_TAB_LINK_ATTRIBUTES} from './RichTextEditorAutoLinkPlugin';
import {useToolbarIcon} from './toolbarIcons';
import {$inlineFormatsOf, formatSelection, inlineFormatLabels, INLINE_FORMAT_ACTIONS, type InlineFormat} from './toolbarSelection';
import type {RichTextEditorToolbarProps} from './RichTextEditorToolbar.types';

defineOptions({name: 'RichTextEditorToolbar', inheritAttrs: false});
const props = withDefaults(defineProps<RichTextEditorToolbarProps>(), {
  size: 'sm', headingLevels: () => ['h1', 'h2', 'h3'], hasLink: true, hasNewTabLinks: true,
});
const dividerStyle = {alignSelf: 'stretch', height: 'auto'} as const;
const editor = useRichTextEditor();
const slots = useSlots();
const toolbar = useTemplateRef<InstanceType<typeof Toolbar>>('toolbar');
const anchor = useTemplateRef<HTMLSpanElement>('anchor');
const linkButton = useTemplateRef<{el?: HTMLElement | null}>('linkButton');
const form = useTemplateRef<HTMLDivElement>('linkForm');
const t = useTranslator();
const icon = useToolbarIcon();
const direction = useDirection();
type BlockFormat = 'paragraph' | 'h1' | 'h2' | 'h3' | 'bullet' | 'number' | 'quote';
const block = ref<BlockFormat>('paragraph');
const formats = ref<Set<InlineFormat>>(new Set());
const canUndo = ref(false);
const canRedo = ref(false);
const editable = ref(editor.isEditable());
const inLink = ref(false);
const linkOpen = ref(false);
const linkEditing = ref(false);
const address = ref('');
const error = ref('');
let selection: RangeSelection | null = null;
let linkContext = {url: '', text: '', linked: false};
defineExpose({el: computed(() => toolbar.value?.el ?? null)});

function noteLinkSelection(current: RangeSelection) {
  selection = current.clone();
  const node = current.anchor.getNode();
  const parent = node.getParent();
  const link = $isLinkNode(node) ? node : $isLinkNode(parent) ? parent : null;
  inLink.value = link !== null;
  linkContext = {url: link?.getURL() ?? '', text: current.getTextContent(), linked: link !== null};
}

function syncSelection() {
  const current = $getSelection();
  if (!$isRangeSelection(current) && !$isNodeSelection(current)) return;
  formats.value = $inlineFormatsOf(current);
  if (!$isRangeSelection(current)) return;
  noteLinkSelection(current);
  const node = current.anchor.getNode();
  const top = node.getKey() === 'root' ? node : node.getTopLevelElementOrThrow();
  if ($isListNode(top)) {
    const list = $getNearestNodeOfType(node, ListNode) ?? top;
    block.value = list.getListType() === 'number' ? 'number' : 'bullet';
  } else if ($isHeadingNode(top)) {
    block.value = top.getTag() as BlockFormat;
  } else {
    block.value = $isQuoteNode(top) ? 'quote' : 'paragraph';
  }
}

function openLink() {
  if (!editor.isEditable() || !props.hasLink) return;
  editor.getEditorState().read(() => {
    const current = $getSelection();
    if ($isRangeSelection(current)) noteLinkSelection(current);
  });
  if (props.promptForUrl) {
    if (linkContext.linked) {
      unlinkSelection();
    } else {
      const text = props.promptForUrl(linkContext.text);
      if (text?.trim()) applyLinkValue(text);
    }
    return;
  }
  address.value = linkContext.url || (linkContext.text.startsWith('http') ? linkContext.text : '');
  linkEditing.value = linkContext.linked;
  error.value = '';
  // 官方滚动目标是 Link 按钮本身（linkButtonRef），不是外层锚点 span。
  linkButton.value?.el?.scrollIntoView?.({block: 'nearest', inline: 'nearest'});
  linkOpen.value = true;
}

function restoreEditor() {
  linkOpen.value = false;
  error.value = '';
  editor.getRootElement()?.focus({preventScroll: true});
  editor.focus();
}

function withSelection(action: () => void) {
  const saved = selection;
  editor.update(() => {
    if (saved) $setSelection(saved.clone());
    action();
  });
}

function applyLinkValue(entered: string) {
  const value = entered.trim();
  const href = toLinkHref(value);
  if (!href) return false;
  const attributes = props.hasNewTabLinks ? NEW_TAB_LINK_ATTRIBUTES : {};
  withSelection(() => {
    const range = $getSelection();
    if ($isRangeSelection(range) && range.isCollapsed()) {
      const node = range.anchor.getNode();
      if (!$isLinkNode(node) && !$isLinkNode(node.getParent())) {
        const link = $createLinkNode(href, attributes);
        link.append($createTextNode(value));
        range.insertNodes([link]);
        return;
      }
    }
    editor.dispatchCommand(TOGGLE_LINK_COMMAND, {url: href, ...attributes});
  });
  return true;
}

function apply(entered: string) {
  if (applyLinkValue(entered)) {
    restoreEditor();
    return;
  }
  error.value = t('@astryx.richTextEditor.link.invalidUrl');
  form.value?.querySelector('input')?.focus();
}

function cancelLink() {
  withSelection(() => {});
  restoreEditor();
}

function unlinkSelection() {
  withSelection(() => { editor.dispatchCommand(TOGGLE_LINK_COMMAND, null); });
}

function removeLink() {
  unlinkSelection();
  restoreEditor();
}

function changedOpen(open: boolean) {
  if (open) openLink();
  else {
    linkOpen.value = false;
    error.value = '';
  }
}

function pickBlock(next: string | null) {
  if (!editable.value || next == null || next === block.value) return;
  if (next === 'bullet' || next === 'number') {
    editor.dispatchCommand(next === 'bullet' ? INSERT_UNORDERED_LIST_COMMAND : INSERT_ORDERED_LIST_COMMAND, undefined);
    return;
  }
  editor.update(() => {
    const range = $getSelection();
    if (!$isRangeSelection(range)) return;
    $setBlocksType(range, () => {
      if (next === 'quote') return $createQuoteNode();
      if (next === 'h1' || next === 'h2' || next === 'h3') return $createHeadingNode(next);
      return $createParagraphNode();
    });
  });
}

onScopeDispose(mergeRegister(
  editor.registerUpdateListener(({editorState}) => { editorState.read(syncSelection); }),
  editor.registerCommand(SELECTION_CHANGE_COMMAND, () => { syncSelection(); return false; }, COMMAND_PRIORITY_CRITICAL),
  editor.registerCommand(CAN_UNDO_COMMAND, value => { canUndo.value = value; return false; }, COMMAND_PRIORITY_CRITICAL),
  editor.registerCommand(CAN_REDO_COMMAND, value => { canRedo.value = value; return false; }, COMMAND_PRIORITY_CRITICAL),
  editor.registerEditableListener(value => { editable.value = value; }),
  // 官方行为：hasLink 时命中精确快捷键即消费事件（preventDefault + return true），
  // 只读编辑器也不例外——只读判定在 openLink/toggle 内部，不在此处。
  editor.registerCommand(KEY_DOWN_COMMAND, event => {
    if (!props.hasLink || !isExactShortcutMatch(event, 'k', {ctrlKey: !IS_APPLE, metaKey: IS_APPLE})) return false;
    event.preventDefault();
    openLink();
    return true;
  }, COMMAND_PRIORITY_NORMAL),
));

const blockOptions = computed(() => {
  const headingLabels = {
    h1: t('@astryx.richTextEditor.toolbar.heading1'),
    h2: t('@astryx.richTextEditor.toolbar.heading2'),
    h3: t('@astryx.richTextEditor.toolbar.heading3'),
  };
  return [
    {value: 'paragraph', label: t('@astryx.richTextEditor.toolbar.paragraph'), icon: icon('paragraph')},
    ...props.headingLevels.map(value => ({value, label: headingLabels[value], icon: icon(value)})),
    {value: 'bullet', label: t('@astryx.richTextEditor.toolbar.bulletedList'), icon: icon('bullet')},
    {value: 'number', label: t('@astryx.richTextEditor.toolbar.numberedList'), icon: icon('number')},
    {value: 'quote', label: t('@astryx.richTextEditor.toolbar.blockQuote'), icon: icon('quote')},
  ];
});
const formatLabels = computed(() => inlineFormatLabels(t));
const undoLabel = computed(() => t('@astryx.richTextEditor.toolbar.undo'));
const redoLabel = computed(() => t('@astryx.richTextEditor.toolbar.redo'));
const applyLabel = computed(() => linkEditing.value ? t('@astryx.richTextEditor.link.update') : t('@astryx.richTextEditor.link.add'));
const removeLabel = computed(() => t('@astryx.richTextEditor.link.remove'));
const cancelLabel = computed(() => t('@astryx.richTextEditor.link.cancel'));
const checkIcon = () => h(Icon, {icon: 'check'});
const closeIcon = () => h(Icon, {icon: 'close'});
const unlinkIcon = () => h('svg', {width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true'}, [
  h('path', {
    d: 'M18 13l2-2a5 5 0 0 0-7-7l-2 2M6 11l-2 2a5 5 0 0 0 7 7l2-2M8 2v3M2 8h3M16 22v-3M22 16h-3',
    stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  }),
]);
const directional = (name: 'undo' | 'redo') => h('span', {
  'aria-hidden': 'true', style: {display: 'inline-flex', transform: direction.value === 'rtl' ? 'scaleX(-1)' : undefined},
}, [icon(name) as VNode]);
const renderEnd = () => props.endContent;
const compactToolbar = {
  '--astryx-section-padding-inline-start': 'var(--spacing-1)', '--astryx-section-padding-inline-end': 'var(--spacing-1)',
  marginBlock: 'calc(-1 * var(--spacing-1))',
};
function formKeyDown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || isImeKeyEvent(event)) return;
  event.preventDefault();
  cancelLink();
}

function preventUrlEnterDefault(event: KeyboardEvent) {
  if (event.key === 'Enter' && !isImeKeyEvent(event)) event.preventDefault();
}
</script>

<template>
  <Toolbar ref="toolbar" v-bind="$attrs" :class-name="className" :xstyle="[compactToolbar, ...(Array.isArray(xstyle) ? xstyle : xstyle ? [xstyle] : [])]"
    :label="label ?? t('@astryx.richTextEditor.toolbar.label')" :size="size">
    <template #start>
      <HStack :gap="1" role="group" :aria-label="t('@astryx.richTextEditor.toolbar.actions')"
        class="astryx-rich-text-editor-toolbar__actions">
        <IconButton :label="undoLabel" :tooltip="undoLabel" :icon="directional('undo')" variant="ghost"
          :is-disabled="!editable || !canUndo" @click="editor.dispatchCommand(UNDO_COMMAND, undefined)" />
        <IconButton :label="redoLabel" :tooltip="redoLabel" :icon="directional('redo')" variant="ghost"
          :is-disabled="!editable || !canRedo" @click="editor.dispatchCommand(REDO_COMMAND, undefined)" />
        <Divider orientation="vertical" :xstyle="dividerStyle" :aria-label="t('@astryx.richTextEditor.toolbar.historyDivider')" />
        <div class="astryx-rich-text-editor-toolbar__fixed">
          <Selector :label="t('@astryx.richTextEditor.toolbar.blockFormat')" is-label-hidden variant="ghost" :size="size"
            :value="block" :options="blockOptions" :start-icon="icon(block)" :is-disabled="!editable" @change="pickBlock" />
        </div>
        <Divider orientation="vertical" :xstyle="dividerStyle" :aria-label="t('@astryx.richTextEditor.toolbar.formatDivider')" />
        <ToggleButton v-for="action in INLINE_FORMAT_ACTIONS" :key="action.format"
          :label="formatLabels[action.format]" :icon="icon(action.icon)" :size="size" is-icon-only
          :is-pressed="formats.has(action.format)" :is-disabled="!editable"
          @pressed-change="formatSelection(editor, action.format)" />
        <span v-if="hasLink" ref="anchor" class="astryx-rich-text-editor-toolbar__fixed">
          <ToggleButton ref="linkButton" :label="t('@astryx.richTextEditor.toolbar.link')" :icon="icon('link')" :size="size" is-icon-only
            :is-pressed="inLink || linkOpen" :is-disabled="!editable" @mousedown.prevent
            :onPressedChange="promptForUrl ? openLink : undefined" />
        </span>
        <template v-if="endContent != null || slots.end">
          <Divider orientation="vertical" :xstyle="dividerStyle" />
          <slot name="end"><component :is="renderEnd" /></slot>
        </template>
      </HStack>
    </template>
  </Toolbar>
  <Popover v-if="hasLink && !promptForUrl" :anchor="anchor"
    :label="t(linkEditing ? '@astryx.richTextEditor.link.editTitle' : '@astryx.richTextEditor.link.insertTitle')"
    :is-open="linkOpen" :is-modal="false" :has-close-button="false" placement="above" alignment="start"
    :width="320" :padding="2" @update:open="changedOpen">
    <template #content>
      <div v-if="linkOpen" ref="linkForm" @keydown="formKeyDown">
        <HStack :gap="1" :vAlign="'start'">
          <StackItem size="fill">
            <TextInput :label="t('@astryx.richTextEditor.link.url')" is-label-hidden :value="address" :size="size"
              width="100%" auto-complete="url" input-mode="url" :has-spell-check="false"
              :placeholder="t('@astryx.richTextEditor.link.urlPlaceholder')"
              :status="error ? {type: 'error', message: error} : undefined" status-variant="detached"
              @change="value => { address = value; error = ''; }" @enter="apply(address)"
              @keydown="preventUrlEnterDefault" />
          </StackItem>
          <IconButton :label="applyLabel" :tooltip="applyLabel" :icon="checkIcon()" variant="ghost" :size="size" @click="apply(address)" />
          <IconButton v-if="linkEditing" :label="removeLabel" :tooltip="removeLabel" :icon="unlinkIcon()" variant="ghost" :size="size" @click="removeLink" />
          <IconButton :label="cancelLabel" :tooltip="cancelLabel" :icon="closeIcon()" variant="ghost" :size="size" @click="cancelLink" />
        </HStack>
      </div>
    </template>
  </Popover>
</template>

<style>
.astryx-rich-text-editor-toolbar__actions {
  flex: 1 1 0%;
  width: 0;
  min-width: 0;
  max-width: 100%;
  overflow: auto hidden;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
}
.astryx-rich-text-editor-toolbar__fixed { display: flex; flex-shrink: 0; }
.astryx-rich-text-editor-toolbar__glyph {
  font-size: var(--text-supporting-size);
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
}
</style>
