<template>
  <!--
    官方 `TruncationTooltip` = `<Tooltip anchorRef content placement />`（Text/TruncationTooltip.tsx）。
    sibling 模式：Text/Heading 自己渲染触发器，本组件只渲染 Tooltip/Layer 层；
    层 id 由 Tooltip 生成并写到锚点的 `aria-describedby`。
  -->
  <component
    v-if="tooltip"
    :is="tooltip"
    :anchor="resolvedAnchor"
    :placement="placement"
    :is-enabled="resolvedAnchor != null && isEnabled">
    <template #content>
      <span class="astryx-text__truncation-tooltip-content"><RenderNode :node="content" /></span>
    </template>
  </component>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Text/TruncationTooltip.tsx

/** Hands the interaction that mounted the truncation tooltip to its trigger. */
import {computed, provide, toValue, type MaybeRefOrGetter, type VNodeChild} from 'vue';
import {RenderNode} from '../Layout/contexts';
import {TooltipPresentInterestContext} from '../Tooltip/tooltipPresentInterest';
import type {LayerPlacement} from './Text.types';
import type {TruncationTooltipInterest} from './useTruncationTooltipInterest';

const props = defineProps<{
  /** 触发元素；tooltip 相对它定位。 */
  anchor?: HTMLElement | null;
  anchorRef?: MaybeRefOrGetter<HTMLElement | null>;
  /** 完整文本（官方 `content` ReactNode）。 */
  content: VNodeChild;
  /** 放置方位。 */
  placement: LayerPlacement;
  /** 触发挂载的那次交互。 */
  interest: TruncationTooltipInterest;
}>();

const resolvedAnchor = computed(() => props.anchor ?? toValue(props.anchorRef) ?? null);
const tooltip = computed(() => props.interest.tooltip.value);
const isEnabled = computed(() => props.interest.isWanted.value);

provide(TooltipPresentInterestContext, props.interest.interestRef);
</script>
