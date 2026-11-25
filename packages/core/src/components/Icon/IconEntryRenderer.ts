// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/Icon.tsx 的 IconFromRegistry 渲染（L476-498）

/**
 * @file IconEntryRenderer.ts
 * @input 解析后的图标条目（生成的图标数据或 Vue 节点）
 * @output 内部渲染器：把图标条目渲染成 VNode
 * @position Icon 字符串模式的内部渲染单元（官方 resolvedIcon 的 Vue 等价渲染）
 */

import {defineComponent, type PropType} from 'vue';
import {isIconGlyph, renderIconGlyph, type IconRenderable} from '../../icons';

export const IconEntryRenderer = defineComponent({
  name: 'AstryxIconEntry',
  props: {
    entry: {type: null as unknown as PropType<IconRenderable>, required: true},
  },
  setup(props) {
    return () => {
      const entry = props.entry;
      return isIconGlyph(entry) ? renderIconGlyph(entry) : entry;
    };
  },
});
