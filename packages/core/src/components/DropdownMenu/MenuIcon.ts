// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/Icon.tsx 的 renderIconSlot 用法

/**
 * @file MenuIcon.ts
 * @input icon（语义名 / Vue 组件 / VNode）、size、color
 * @output MenuIcon —— 菜单图标槽的渲染包装（**内部组件，不导出**）
 * @position DropdownMenu 家族内部；item 的 startContent、submenu 的 caret 共用。
 *
 * 官方在 JSX 里直接写 `renderIconSlot(icon, {size, color})`；Vue 模板里
 * 用 `<MenuIcon>` 包一层，内部调用同一个 `renderIconSlot`，保证图标 DOM
 * （`astryx-icon` 稳定类 + data-size/data-color + svg）与官方一致。
 */

import {defineComponent, type PropType} from 'vue';
import {renderIconSlot} from '../Icon';
import type {IconColor, IconSize, IconType} from '../Icon';

export const MenuIcon = defineComponent({
  name: 'AstryxMenuIcon',
  props: {
    icon: {
      type: [String, Object, Function] as PropType<IconType | string>,
      required: true,
    },
    size: {type: String as PropType<IconSize>, default: 'sm'},
    color: {type: String as PropType<IconColor>, default: 'secondary'},
  },
  setup(props) {
    return () => renderIconSlot(props.icon, {size: props.size, color: props.color});
  },
});

export default MenuIcon;
