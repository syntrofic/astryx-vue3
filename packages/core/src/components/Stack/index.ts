// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file index.ts
 * @input Stack / HStack / VStack 组件与类型
 * @output 对应官方 `src/Stack/index.ts` 的导出集合（StackItem 见下）
 * @position `@syntrofic/core/Stack` 子路径入口。
 *
 * 导出集合与官方一致：Stack / HStack / VStack / StackItem。
 *
 * `StackItem` 的客户端滚动区命名（`StackItemScrollRegion` +
 * `useScrollRegionProps`）依赖 AppShell 共享观察器与 i18n，属后续批次；
 * 本版保留结构 + 全部样式，偏差登记见 `docs/parity/StackItem.md`。
 */

export {default as Stack} from './Stack.vue';
export type {
  StackProps,
  StackAlignment,
  StackDirection,
  StackMainAlignment,
  StackCrossAlignment,
  StackWrap,
} from './Stack.types';

// 官方 Stack/index.ts 从各自目录 re-export 便利包装组件。
export {default as HStack} from '../HStack/HStack.vue';
export type {HStackProps} from '../HStack/HStack.types';

export {default as VStack} from '../VStack/VStack.vue';
export type {VStackProps} from '../VStack/VStack.types';

// StackItem 与 Stack 同目录（官方 `src/Stack/StackItem.tsx`）。
export {default as StackItem} from './StackItem.vue';
export type {
  StackItemProps,
  StackItemSize,
  StackItemCrossAlignSelf,
} from './StackItem.types';
