// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CheckboxInput/CheckboxRowPressContext.ts

/**
 * @file CheckboxRowPressContext.ts
 * @input 共享的 layer-scoped context 工厂
 * @output CheckboxRowPressContext: whether the row is its checkbox's press surface
 * @position Internal; CheckboxListItem provides it, CheckboxInput reads it
 *
 * Such a row carries the shared press marker (composables/pressFeedback)。Its
 * checkbox carries none, so a finger anywhere on the row presses the row.
 * It is layer-scoped and wraps only the row's own checkbox.
 *
 * Vue 形态：provide 的值可以是 `Ref<boolean>`（行方 computed）或裸 boolean，
 * 消费端用 `toValue` 解开。
 */

import type {Ref} from 'vue';
import {createLayerScopedContext} from '../Layer/layerScopedContext';

export const CheckboxRowPressContext = createLayerScopedContext<
  Readonly<Ref<boolean>> | boolean
>('CheckboxRowPressContext', 1, false);
