// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/Icon.tsx 的 renderIconSlot（L508-523）

/**
 * @file renderIconSlot.ts
 * @input 图标槽值（语义名 / Vue 组件 / 已渲染 VNode）与可选 size/color
 * @output renderIconSlot —— 组件图标槽的统一渲染入口
 * @position 其它组件把「语义名或自定义图标」统一交给 Icon 渲染时使用
 *
 * 语义与官方一致：
 * - 语义名字符串 → `<Icon icon={name} {...props} />`；
 * - 组件（函数式组件 / defineComponent 对象）→ `<Icon icon={component} {...props} />`；
 * - 其它（已渲染 VNode）原样返回。
 */

import {h, isVNode} from 'vue';
import Icon from './Icon.vue';
import type {IconSlotProps, IconType} from './Icon.types';
import type {IconName, NamespacedIconName} from './registry';
import type {VNodeChild} from 'vue';

/**
 * 渲染图标槽值：语义名/组件包进 Icon；其它可渲染值原样返回。
 */
export function renderIconSlot(
  icon: VNodeChild | IconType | IconName | NamespacedIconName,
  props?: IconSlotProps,
): VNodeChild {
  if (typeof icon === 'string') {
    return h(Icon, {...props, icon: icon as IconName});
  }
  if (
    typeof icon === 'function' ||
    (typeof icon === 'object' && icon !== null && !isVNode(icon) && ('render' in icon || 'setup' in icon))
  ) {
    return h(Icon, {...props, icon: icon as IconType});
  }
  return icon as VNodeChild;
}
