<template>
  <Button
    variant="ghost"
    size="sm"
    :label="label"
    :tooltip="TOOLTIP"
    class="astryx-input-clear-button"
    is-icon-only
    @pointerdown="handlePointerDown"
    @mousedown.prevent
    @click="onClick">
    <template #icon>
      <Icon
        icon="close"
        size="sm"
        color="secondary"
        :class="['astryx-input-clear-icon', iconClassName]" />
    </template>
  </Button>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/InputClearButton.tsx（192 行）

/**
 * @file FileInputClearButton.vue
 * @input label（上下文可访问名 "Clear {label}"）/ onClick / iconClassName
 * @output 清除按钮：ghost sm 图标按钮，稳定主题 target 类
 *   `.astryx-input-clear-button` 与 `.astryx-input-clear-icon`；可见 tooltip 固定
 *   本地化的通用 "Clear"。
 * @position FileInput 的清除 affordance（其它 Field 组合输入各持一份，遵循
 *   「组件目录之间不 import 私有文件」的契约；与 TextInputClearButton 等价）。
 *
 * 语义差异（ButtonHitArea）：官方 `ButtonHitAreaContext` 的触摸
 * 命中带（WebKit 邻近点击）已随 `composables/clearButtonHitArea.ts` +
 * `provideButtonHitArea` 接线（W11-hitArea，见 `docs/parity/composables.md` §5）；SSR/DOM 结构不受影响。
 */

import {computed} from 'vue';
import {Button} from '../Button';
import {Icon} from '../Icon';
import {provideButtonHitArea} from '../../composables/buttonHitArea';
import {CLEAR_BUTTON_HIT_AREA} from '../../composables/clearButtonHitArea';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import clearButtonEnglish from '../../i18n/generated-english/Field/InputClearButton.generated';

registerEnglishFallback(clearButtonEnglish);

defineOptions({name: 'AstryxFileInputClearButton'});

// 官方 `ButtonHitAreaContext value={CLEAR_BUTTON_HIT_AREA}`：粗指针下清除按钮
// 的命中带向 44px 扩张，且向输入框邻近部件最多外扩 PART_REACH=2px。
provideButtonHitArea(CLEAR_BUTTON_HIT_AREA);

withDefaults(
  defineProps<{
    label: string;
    onClick?: (e: MouseEvent) => void;
    iconClassName?: string;
  }>(),
  {onClick: undefined, iconClassName: undefined},
);

// 官方 `t('@astryx.inputClearButton.tooltip')`：通用 "Clear"。
const t = useComponentTranslator();
const TOOLTIP = computed(() => t('@astryx.inputClearButton.tooltip'));

function handlePointerDown(event: PointerEvent): void {
  // 官方：非触摸指针在 pointerdown 阶段 preventDefault（触摸由 mousedown 处理）。
  if (event.pointerType !== 'touch') {
    event.preventDefault();
  }
}
</script>
