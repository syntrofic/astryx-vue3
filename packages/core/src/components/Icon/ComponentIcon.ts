// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/ComponentIcon.tsx（71 行）

/**
 * @file ComponentIcon.ts
 * @input 组件图标槽（slot）、槽 state、组件自身 fallback、可选调用方提供的图标内容
 * @output ComponentIcon —— 组件渲染可主题化图标槽的共享渲染器
 * @position 组件用其渲染「调用方内容 → 主题槽 → 组件 fallback」的图标位
 *
 * 语义与官方一致：
 * - 调用方内容（`content`）一旦提供（含 null）就优先渲染；
 * - 否则解析主题 `componentIcons[slot]` 调整 fallback，再通过 `Icon` 渲染共享图稿；
 * - 解析结果为 null 时不渲染。
 */

import {defineComponent, h, toRef, type PropType} from 'vue';
import {isIconGlyph, renderIconGlyph} from '../../icons';
import Icon from './Icon.vue';
import {useComponentIcon} from './useIcon';
import type {IconColor, IconVariant} from './Icon.types';
import type {
  ComponentIconFallback,
  ComponentIconSlotName,
  ComponentIconSlotState,
  IconNodeValue,
} from './registry';

export const ComponentIcon = defineComponent({
  name: 'AstryxComponentIcon',
  props: {
    /** 组件图标槽名（如 `'table-sort-indicator'`）。 */
    slot: {type: String as PropType<ComponentIconSlotName>, required: true},
    /** 槽 state：无状态槽传 undefined。 */
    state: {type: [Object, String] as PropType<ComponentIconSlotState<ComponentIconSlotName> | undefined>, default: undefined},
    /** 组件自身图标名（或 null / {icon, variant, size}）。 */
    fallback: {
      type: [String, Object] as unknown as PropType<ComponentIconFallback>,
      default: null,
    },
    /** 图标颜色。 */
    color: {type: String as PropType<IconColor>, default: undefined},
    /**
     * 组件调用方提供的图标内容。设置后（null 也算）直接渲染它，不再解析槽。
     * 未提供（undefined）时才走「主题槽 → fallback」。
     */
    content: {type: null as unknown as PropType<IconNodeValue>, default: undefined},
  },
  setup(props) {
    // 官方 useComponentIcon 在 SlotIcon 中调用；Vue 版同样只在需要时解析。
    const resolved = useComponentIcon(
      props.slot as ComponentIconSlotName,
      toRef(props, 'state') as never,
      toRef(props, 'fallback'),
    );
    return () => {
      const content = props.content;
      if (content !== undefined) return isIconGlyph(content) ? renderIconGlyph(content) : content;
      const value = resolved.value;
      if (value.icon == null) return null;
      return h(Icon, {
        icon: value.icon,
        variant: value.variant as IconVariant | undefined,
        size: value.size,
        color: props.color,
      });
    };
  },
});
