// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Link/LinkContext.ts

/**
 * @file LinkContext.ts
 * @output LinkContext / LinkContextValue —— LinkProvider 的注入上下文
 * @position 多态链接支持；默认 null（组件回退到原生 <a>）。
 */

import {computed, inject, isRef, type ComputedRef} from 'vue';
import type {LinkComponentType} from './Link.types';
import {createSharedContext} from '../../utils/sharedContext';

/** Context value for the link provider. */
export interface LinkContextValue {
  component: LinkComponentType;
}

/**
 * Context for providing a custom link component to all Astryx components.
 * Defaults to null (components fall back to native `<a>`).
 */
/** Provider 可以传普通对象或 computed（官方 useMemo 的等价物）。 */
export type LinkContextProvided = LinkContextValue | ComputedRef<LinkContextValue>;

export const LinkContext = createSharedContext<LinkContextProvided | null>(
  'LinkContext', 1, null,
).key;

/** 读取并解包 LinkProvider 上下文；未提供时为 null。 */
export function injectLinkContext(): ComputedRef<LinkContextValue | null> {
  const ctx = inject(LinkContext, null);
  return computed(() => {
    if (ctx == null) {
      return null;
    }
    return isRef(ctx) ? ctx.value : ctx;
  });
}
