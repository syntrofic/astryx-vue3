<template>
  <span
    ref="rootEl"
    v-bind="$attrs"
    data-astryx-token=""
    :data-astryx-token-value="token.value"
    :contenteditable="false"
    :class="['astryx-chat-composer-input__token-span', props.className]"
    :style="[toStyle(props.xstyle), props.style]">
    <ChatTokenNode :token="token" />
  </span>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatComposerInput.tsx 的
// ChatComposerTokenElement（最后 20 行）

/**
 * @file ChatComposerTokenElement.vue
 * @input props: token / xstyle / className / style
 * @output 自定义渲染 token 的元素包装（`data-astryx-token` +
 *   `data-astryx-token-value` + `contenteditable=false`）。
 * @position 供消费方渲染自定义 token（story / 外部组合）使用；官方 index.ts
 *   从 ChatComposerInput 导出。
 */

import {useTemplateRef} from 'vue';
import {useElementRef} from '../../composables/useMergedRefs';
import {themeProps, toStyle} from '../../utils';
import {ChatTokenNode} from './ChatTokenNode';
import type {ChatComposerTokenElementProps} from './ChatComposerInput.types';

defineOptions({name: 'AstryxChatComposerTokenElement', inheritAttrs: false});

// tokenSpan 样式（官方 styles.tokenSpan）挂在内部类上；themeProps 未调用。
void themeProps;

const props = withDefaults(defineProps<ChatComposerTokenElementProps>(), {
  xstyle: undefined,
  className: undefined,
  style: undefined,
});
const rootEl = useTemplateRef<HTMLSpanElement>('rootEl');
useElementRef(() => rootEl.value, () => props.elementRef);
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  .astryx-chat-composer-input__token-span {
    display: inline-flex;
    align-items: center;
    height: 1lh;
    vertical-align: top;
  }
}
</style>
