<template>
  <Button
    ref="buttonRef"
    v-bind="buttonAttrs()"
    :icon="usesIconSlot() ? undefined : props.icon"
    is-icon-only>
    <template v-if="usesIconSlot()" #icon>
      <slot name="icon"><component :is="functionalIcon" /></slot>
    </template>
  </Button>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/IconButton/IconButton.tsx（33 行）

/**
 * @file IconButton.vue
 * @input props: 与 Button 相同（去掉 isIconOnly / endContent）+ icon（必填）；
 *   slots: icon（优先于 icon prop）
 * @output 薄包装：`<Button {...props} :icon="icon" is-icon-only />`
 * @position 显式、可 grep、code-mod 安全的图标按钮。
 *
 * DOM 与官方完全一致（官方不新增任何节点，只是把 isIconOnly 固定为 true）。
 * 官方省略 `children` / `endContent`：Vue 版同样不渲染默认插槽与 end-content
 * （见 README 映射表）。
 */

import {computed, useAttrs, useSlots, useTemplateRef} from 'vue';
import {Button} from '../Button';
import type {IconButtonProps} from './IconButton.types';

defineOptions({name: 'AstryxIconButton', inheritAttrs: false});

const props = defineProps<IconButtonProps>();
const slots = useSlots();
const buttonRef = useTemplateRef<{el?: HTMLElement | null; focus?: () => void; blur?: () => void}>('buttonRef');
/** 官方 ref 转发到 Button 根元素；Vue 版委托 Button 的 expose。 */
defineExpose({
  el: computed(() => buttonRef.value?.el ?? null),
  focus: () => buttonRef.value?.focus?.(),
  blur: () => buttonRef.value?.blur?.(),
});
const attrs = useAttrs();

/** 官方 `<Button {...props} icon={icon} isIconOnly />`：icon 单独传，其余原样透传。 */
const functionalIcon = computed(() => typeof props.icon === 'function' ? props.icon : undefined);
const usesIconSlot = () => !!slots.icon || functionalIcon.value != null;

function buttonAttrs() {
  const {icon: _icon, ...rest} = props;
  return {...rest, ...attrs};
}
</script>
