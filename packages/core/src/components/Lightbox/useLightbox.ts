// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Lightbox/useLightbox.tsx（157 行）

/**
 * @file useLightbox.ts
 * @input LightboxOptions（media + 其余 Lightbox props）
 * @output useLightbox：打开/关闭状态 + 画廊索引 + 触发器 a11y props + 可渲染的
 *   Lightbox props / VNode
 * @position 使用便利层；核心行为全部在 Lightbox.vue。
 *
 * 与官方（React）的映射：
 * - `element: ReactNode`（官方直接渲染的 `<Lightbox>` 元素）→ `lightboxProps`
 *   （推荐绑定形式）+ `element`（VNode 形式，`h(Lightbox, props)`）；
 * - `isOpen` / `index` 在官方是快照值，Vue 版是 `Readonly<Ref>`（组合式 API 惯例）；
 * - `triggerProps` / `getTriggerProps` 的字段与语义逐条一致
 *   （role=button、tabindex=0、aria-haspopup=dialog、Enter/Space 打开并 preventDefault）。
 */

import {computed, h, ref, toValue, type MaybeRefOrGetter, type VNode} from 'vue';
import Lightbox from './Lightbox.vue';
import type {
  LightboxElementProps,
  UseLightboxOptions,
  UseLightboxReturn,
} from './Lightbox.types';

type TriggerProps = UseLightboxReturn['triggerProps'];

export function useLightbox(options: MaybeRefOrGetter<UseLightboxOptions>): UseLightboxReturn {
  const isOpen = ref(false);
  const index = ref(0);

  function open(nextIndex = 0): void {
    index.value = nextIndex;
    isOpen.value = true;
  }

  function close(): void {
    isOpen.value = false;
  }

  function triggerPropsFor(openAt: number): TriggerProps {
    return {
      role: 'button',
      tabIndex: 0,
      'aria-haspopup': 'dialog',
      onClick: () => open(openAt),
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open(openAt);
        }
      },
    };
  }

  const triggerProps: TriggerProps = triggerPropsFor(0);

  const getTriggerProps: UseLightboxReturn['getTriggerProps'] = (openAt: number) =>
    triggerPropsFor(openAt);

  const lightboxProps = computed<LightboxElementProps>(() => ({
    ...toValue(options),
    isOpen: isOpen.value,
    index: index.value,
    onOpenChange: (next: boolean) => {
      if (!next) {
        isOpen.value = false;
      }
    },
    onIndexChange: (next: number) => {
      index.value = next;
    },
  }));

  const element = computed<VNode>(() => h(Lightbox, lightboxProps.value));

  return {
    open,
    close,
    isOpen,
    index,
    lightboxProps,
    element,
    triggerProps,
    getTriggerProps,
  };
}

/** 官方 `LightboxMedia` 在本模块的便捷 re-export（与官方同形）。 */
export type {LightboxMedia} from './Lightbox.types';
