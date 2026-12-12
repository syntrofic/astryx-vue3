// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/useLayer.tsx 的 id 生成（useId）

/**
 * @file layerId.ts
 * @input 无
 * @output useLayerId：与官方 useId 同语义、但归一化后与 React 同形的 id
 * @position Layer 基础设施；Tooltip / HoverCard / InfoTip / Popover 的
 *   aria-describedby / aria-controls 目标 id 都从这里生成。
 *
 * 保留既有层 id 格式，唯一性由 Vue useId 提供。Tooltip 的描述节点有独立 id，
 * 在层首次展示前由隐藏文本承载。详见 docs/parity/Tooltip.md。
 */

import {useId} from 'vue';

export function useLayerId(): string {
  const raw = useId();
  if (raw.startsWith('v-')) {
    return `_R_${raw.slice(2)}_`;
  }
  return raw;
}
