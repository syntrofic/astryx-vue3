<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script setup lang="ts">
import {onBeforeUnmount, onMounted, shallowRef, useId} from 'vue';
import {$isCodeNode} from '@lexical/code';
import {$isListItemNode, $isListNode} from '@lexical/list';
import {$getNodeByKey, $getRoot, type LexicalNode, type NodeKey} from 'lexical';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import type {CodeLanguage} from '@syntrofic/core/CodeBlock';
import {observeResize} from '@syntrofic/core/utils';
import {useRichTextEditor} from '../editorContext';
import {$getTaskState, $setTaskState} from '../markdownTaskList';
import {listedLanguage} from '../codeLanguages';
import RichTextViewCodeHeader from './RichTextViewCodeHeader.vue';

const props = withDefaults(defineProps<{
  codeLanguages?: ReadonlyArray<CodeLanguage>;
  isReadOnly?: boolean;
}>(), {isReadOnly: true});
const editor = useRichTextEditor();
const id = useId();

interface CodePlacement {
  key: NodeKey;
  language: string | null;
  element: HTMLElement;
  top: number;
  left: number;
  width: number;
  direction: 'ltr' | 'rtl';
}

interface TaskPlacement {
  key: NodeKey;
  label: string;
  checked: boolean;
  top: number;
  left: number;
}

const code = shallowRef<CodePlacement[]>([]);
const tasks = shallowRef<TaskPlacement[]>([]);

function taskId(key: NodeKey) {
  return `${id}-task-${key}`;
}

let frame = 0;
function measure() {
  frame = 0;
  const root = editor.getRootElement();
  const container = root?.parentElement;
  if (!root || !container) {
    code.value = [];
    tasks.value = [];
    return;
  }

  const origin = container.getBoundingClientRect();
  const nextCode: CodePlacement[] = [];
  const nextTasks: TaskPlacement[] = [];
  editor.getEditorState().read(() => {
    function visit(node: LexicalNode) {
      if (!$isListNode(node)) return;
      for (const item of node.getChildren()) {
        if (!$isListItemNode(item)) continue;
        const wrapper = item.getChildrenSize() === 1 && $isListNode(item.getFirstChild());
        if (!wrapper && node.getListType() !== 'number') {
          const key = item.getKey();
          const element = editor.getElementByKey(key);
          const task = $getTaskState(item);
          if (element && task) {
            element.setAttribute('data-richtext-task', '');
            element.setAttribute('aria-owns', taskId(key));
            element.removeAttribute('aria-checked');
            element.removeAttribute('role');
            element.removeAttribute('tabindex');
            const {left, right, top} = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            nextTasks.push({
              key, label: item.getTextContent(), checked: task === 'checked',
              top: top - origin.top + (parseFloat(style.paddingTop) || 0),
              left: (style.direction === 'rtl' ? right - 20 : left) - origin.left,
            });
          } else {
            element?.removeAttribute('data-richtext-task');
            element?.removeAttribute('aria-owns');
          }
        }
        item.getChildren().forEach(visit);
      }
    }

    for (const node of $getRoot().getChildren()) {
      visit(node);
      if (!$isCodeNode(node)) continue;
      const key = node.getKey();
      const element = editor.getElementByKey(key);
      if (!element) continue;
      const box = element.getBoundingClientRect();
      const language = node.getLanguage();
      nextCode.push({
        key, element, language: !language || language === 'plaintext' ? null : language,
        top: box.top - origin.top + element.clientTop,
        left: box.left - origin.left + element.clientLeft,
        width: element.clientWidth,
        direction: getComputedStyle(container).direction === 'rtl' ? 'rtl' : 'ltr',
      });
    }
  });
  code.value = nextCode;
  tasks.value = nextTasks;
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(measure);
}
let releases: (() => void)[] = [];
onMounted(() => {
  let stop: (() => void) | undefined;
  releases = [
    editor.registerRootListener(root => {
      stop?.();
      stop = root ? observeResize(root, schedule) : undefined;
      schedule();
    }),
    editor.registerUpdateListener(schedule),
    () => stop?.(),
  ];
  window.addEventListener('resize', schedule);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  for (const dispose of releases) dispose();
  window.removeEventListener('resize', schedule);
});

function updateTask(key: NodeKey, checked: boolean) {
  if (props.isReadOnly || !editor.isEditable()) return;
  editor.update(() => {
    const node = $getNodeByKey(key);
    if ($isListItemNode(node)) $setTaskState(node, checked ? 'checked' : 'unchecked');
  });
}

function keepCheckboxOutOfTabOrder(checkbox: unknown) {
  const element = (checkbox as {el?: HTMLInputElement} | null)?.el;
  if (element) element.tabIndex = -1;
}
</script>

<template>
  <RichTextViewCodeHeader
    v-for="block in code" :key="block.key"
    :block-key="block.key" :element="block.element" :language="block.language"
    :label="block.language ? listedLanguage(codeLanguages, block.language)?.name : undefined"
    :direction="block.direction" :top="block.top" :left="block.left" :width="block.width" />
  <div v-for="task in tasks" :id="taskId(task.key)" :key="task.key"
    data-richtext-task-checkbox
    :style="{position: 'absolute', top: task.top + 'px', left: task.left + 'px'}">
    <CheckboxInput
      :ref="keepCheckboxOutOfTabOrder"
      size="sm" :label="task.label" is-label-hidden :value="task.checked" :is-read-only="isReadOnly"
      @change="updateTask(task.key, $event)" />
  </div>
</template>
