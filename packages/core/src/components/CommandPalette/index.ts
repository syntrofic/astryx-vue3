// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CommandPalette/index.ts

/**
 * @file index.ts
 * @input 命令面板家族 SFC + 类型 + 上下文
 * @output 与官方 `src/CommandPalette/index.ts` 对齐的导出集合：
 *   CommandPalette / CommandPaletteInput / CommandPaletteList /
 *   CommandPaletteItem / CommandPaletteGroup / CommandPaletteFooter /
 *   CommandPaletteEmpty + 全部 Props 类型 + useCommandPaletteContext /
 *   CommandPaletteContextValue
 * @position 组件目录入口；根 `packages/core/src/index.ts` 由 Lead 统一生成。
 *
 * Vue 增补（官方为包内部 seam，不属公开导出；Vue 目录内组件需要经入口共享）：
 * - CommandPaletteSurfaceContext / useCommandPaletteSurface（isInline 预览面，
 *   替代官方跨目录读取 DialogContext.isInline）；
 * - BusyStartSettleContext / useBusyStartSettle（官方同名内部 context）；
 * - commandPaletteText（Vue 版兼容导出；英文单一来源是 generated-english）。
 */

import './command-palette-extra.css';

import CommandPalette from './CommandPalette.vue';
import CommandPaletteEmpty from './CommandPaletteEmpty.vue';
import CommandPaletteFooter from './CommandPaletteFooter.vue';
import CommandPaletteGroup from './CommandPaletteGroup.vue';
import CommandPaletteInput from './CommandPaletteInput.vue';
import CommandPaletteItem from './CommandPaletteItem.vue';
import CommandPaletteList from './CommandPaletteList.vue';

export {
  CommandPalette,
  CommandPaletteEmpty,
  CommandPaletteFooter,
  CommandPaletteGroup,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
};

export {
  CommandPaletteContext,
  CommandPaletteSurfaceContext,
  BusyStartSettleContext,
  useCommandPaletteContext,
  useCommandPaletteSurface,
  useBusyStartSettle,
  type CommandPaletteSurfaceValue,
  type RegisterBusyStartSettle,
} from './CommandPalette.context';

export {commandPaletteText} from './CommandPalette.text';

export type {
  CommandPaletteProps,
  CommandPaletteInputProps,
  CommandPaletteListProps,
  CommandPaletteItemProps,
  CommandPaletteGroupProps,
  CommandPaletteFooterProps,
  CommandPaletteEmptyProps,
  CommandPaletteContextValue,
  CommandPaletteItem as CommandPaletteSearchableItem,
} from './CommandPalette.types';
