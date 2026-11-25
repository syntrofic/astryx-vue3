<template>
  <span
    ref="el"
    v-bind="rootProps"
    :class="props.className"
    :style="[toStyle(props.xstyle), props.style]">
    <template v-for="(part, index) in parts" :key="index">
      <template v-if="part.kind === 'text'">{{ part.text }}</template>
      <span v-else class="astryx-chat-tokenized-text__token">
        <ChatTokenNode :token="part.token" />
      </span>
    </template>
  </span>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatTokenizedText.tsx（195 行）

/**
 * @file ChatTokenizedText.vue
 * @input props: children / tokens / xstyle / className / style；默认插槽
 * @output 把纯文本里的 token 值替换为内联 token 内容（Badge 或自定义渲染）。
 *   稳定类 `.astryx-chat-tokenized-text`。
 * @position Chat 家族工具组件；与 ChatComposerInput 的 token 定义共用。
 *
 * 关键行为（逐条照抄官方）：
 * - 文本为空 / tokens 为空 → 原样渲染文本；
 * - 只匹配非空 token value；按 value 字面量切分（正则转义），后者覆盖前者；
 * - token 包装为 `inline-flex; height:1lh; vertical-align:top`，与输入框内
 *   token 对齐（发送后 token 不跳动）。
 */

import {computed, ref, useSlots, type VNode} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {useMergedRootProps} from './chatInternals';
import {ChatTokenNode} from './ChatTokenNode';
import type {ChatComposerToken} from './chatComposerToken';
import type {ChatTokenizedTextProps} from './ChatTokenizedText.types';

defineOptions({name: 'AstryxChatTokenizedText', inheritAttrs: false});

const el = ref<HTMLSpanElement | null>(null);
defineExpose({el});

const rootProps = useMergedRootProps(() => themeProps('chat-tokenized-text', {}));

const props = defineProps<ChatTokenizedTextProps>();
const slots = useSlots();

/** 官方 `children: string`（Vue 里默认插槽优先，prop 作为迁移兼容）。 */
const text = computed<string>(() => {
  if (props.children != null) {
    return String(props.children);
  }
  const nodes = (slots.default?.() ?? []) as unknown[];
  let out = '';
  for (const node of nodes) {
    if (typeof node === 'string' || typeof node === 'number') {
      out += String(node);
    } else if (node != null && typeof node === 'object' && 'children' in (node as VNode)) {
      const children = (node as VNode).children;
      if (typeof children === 'string') {
        out += children;
      }
    }
  }
  return out;
});

type Part = {kind: 'text'; text: string} | {kind: 'token'; token: ChatComposerToken};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderTokens(value: string, tokens: ChatComposerToken[]): Part[] {
  const matchable = tokens.filter(token => token.value.length > 0);
  if (matchable.length === 0) {
    return [{kind: 'text', text: value}];
  }
  const pattern = matchable.map(token => escapeRegExp(token.value)).join('|');
  const regex = new RegExp(`(${pattern})`, 'g');
  const tokenMap = new Map<string, ChatComposerToken>();
  for (const token of matchable) {
    tokenMap.set(token.value, token);
  }
  const parts: Part[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(value)) !== null) {
    if (match.index > lastIndex) {
      parts.push({kind: 'text', text: value.slice(lastIndex, match.index)});
    }
    const matched = match[0];
    const token = tokenMap.get(matched);
    if (token) {
      parts.push({kind: 'token', token});
    }
    lastIndex = match.index + matched.length;
  }
  if (lastIndex < value.length) {
    parts.push({kind: 'text', text: value.slice(lastIndex)});
  }
  return parts;
}

const parts = computed<Part[]>(() =>
  !text.value || props.tokens == null || props.tokens.length === 0
    ? [{kind: 'text', text: text.value ?? ''}]
    : renderTokens(text.value, props.tokens),
);
</script>

<style>
@layer astryx-base {
  .astryx-chat-tokenized-text {
    display: inline;
  }
  .astryx-chat-tokenized-text__token {
    display: inline-flex;
    align-items: center;
    height: 1lh;
    vertical-align: top;
  }
}
</style>
