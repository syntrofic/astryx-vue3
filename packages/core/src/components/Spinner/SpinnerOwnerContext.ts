// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Spinner/SpinnerOwnerContext.ts

/**
 * @file SpinnerOwnerContext.ts
 * @output SpinnerOwnerContext / provideSpinnerOwner / useIsComposedInOwner：
 *   在「拥有任务」的 Core 组件内部为 true，被组合的 Spinner 因此保持静默
 * @position core 内部机制：不从 Spinner/index.ts 导出，与官方一致
 *   （官方 core 的 `exports` 不列出该模块；core 内组件按路径直接 import）。
 *
 * 官方用 `createSharedContext`（跨包副本共享的 React context，React context
 * 天然穿透 portal）；Vue 的 provide/inject 沿组件树传播、同样穿透 Teleport，
 * 语义等价。`Symbol.for` 版本化键与 `createLayerScopedContext` 同款，
 * 让 swizzle 副本与包本体共享同一个注入键。
 *
 * SYNC: When modified, update:
 * - packages/core/src/components/Spinner/Spinner.vue
 */

import {inject, provide, type InjectionKey} from 'vue';

/** 官方 `SpinnerOwnerContext`：默认 false（独立 Spinner 自己播报）。 */
export const SpinnerOwnerContext: InjectionKey<boolean> = Symbol.for(
  'astryx.context.SpinnerOwnerContext.v1',
);

/**
 * 声明当前子树的 Spinner 由本组件代为播报（官方 `<SpinnerOwnerContext value>`）。
 * 只能在 `setup()` 里调用。
 */
export function provideSpinnerOwner(value: boolean = true): void {
  provide(SpinnerOwnerContext, value);
}

/** 读取最近的 SpinnerOwnerContext；不在 owner 内时为 false。 */
export function useIsComposedInOwner(): boolean {
  return inject(SpinnerOwnerContext, false);
}
