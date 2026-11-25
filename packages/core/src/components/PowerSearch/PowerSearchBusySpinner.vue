<template>
  <!--
    官方 Tokenizer EndLane 的 idle Spinner（`<Spinner size="sm" aria-label="Loading"
    role="img" aria-hidden />`）。Vue Spinner 组件不转发 `role`（模板内固定
    progressbar），这里按官方 Spinner 的 SSR DOM 契约内联渲染同一子树；视觉上
    idle Spinner 由 runtime CSS 隐藏（官方 idleSpinner: visibility/content-visibility
    hidden），因此不需要完整 Spinner 样式。
  -->
  <span
    role="img"
    aria-label="Loading"
    aria-hidden="true"
    class="astryx-spinner astryx-power-search__busy-spinner"
    data-size="sm"
    data-shade="default"
    :style="boxStyle">
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      class="astryx-spinner__ring">
      <circle
        cx="50%"
        cy="50%"
        r="5"
        stroke-width="2"
        class="astryx-spinner__circle astryx-spinner__track" />
    </svg>
    <span aria-hidden="true" class="astryx-spinner__rotor">
      <svg width="14" height="14" class="astryx-spinner__ring">
        <circle
          cx="50%"
          cy="50%"
          r="5"
          stroke-width="2"
          :stroke-dasharray="dashArray"
          class="astryx-spinner__circle astryx-spinner__arc" />
      </svg>
    </span>
  </span>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Tokenizer/Tokenizer.tsx 的 EndLane Spinner
//         + src/Spinner/Spinner.tsx 的 SSR 几何（sm 档）

/**
 * @file PowerSearchBusySpinner.vue
 * @input 无（固定 sm / default / idle）
 * @output 官方 EndLane idle Spinner 的同构 DOM（role="img" + 轨道/转子 SVG）
 * @position PowerSearch 内部组件；仅用于 EndLane 的 busy 槽占位。
 *
 * TEMP-PENDING：Vue Spinner 组件不支持 `role` 透传（模板固定 role="progressbar"），
 * 因此以同构 DOM + runtime CSS 隐藏实现；Spinner 支持 role 透传后替换为
 * `<Spinner size="sm" aria-label="Loading" role="img" aria-hidden />`。
 */

defineOptions({name: 'PowerSearchBusySpinner'});

// 官方 Spinner 几何（SIZES.sm：diameter 10 / border 2 → 渲染盒 14）。
const DIAMETER = 10;
const ARC_FRACTION = 0.375;
const CIRCUMFERENCE = Math.PI * DIAMETER;
const ARC_LENGTH = CIRCUMFERENCE * ARC_FRACTION;
const DASH_ARRAY = `${ARC_LENGTH} ${CIRCUMFERENCE - ARC_LENGTH}`;
const BOX_SIZE = DIAMETER + 2 * 2;

const dashArray = DASH_ARRAY;
const boxStyle = {
  width: 'var(--_spinner-box-size, 14px)',
  height: 'var(--_spinner-box-size, 14px)',
};
void BOX_SIZE;
</script>
