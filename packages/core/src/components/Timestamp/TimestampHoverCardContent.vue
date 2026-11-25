<template>
  <dl class="astryx-timestamp__hover-card" :class="gridClass">
    <div
      v-for="(line, index) in lines"
      :key="index"
      class="astryx-timestamp__hover-card-row">
      <dt v-if="hasLabelColumn" class="astryx-timestamp__hover-card-label">
        <template v-if="hasLabel(line)">{{ line.label }}</template>
        <VisuallyHidden v-else>{{ line.zoneName }}</VisuallyHidden>
      </dt>
      <VisuallyHidden v-else as="dt">{{ line.zoneName }}</VisuallyHidden>
      <dd
        class="astryx-timestamp__hover-card-value"
        :class="{'astryx-timestamp__hover-card-value-cells': hasActionColumn}">
        <span v-if="hasActionColumn">{{ line.value }}</span>
        <template v-else>{{ line.value }}</template>
        <span
          v-if="hasActionColumn"
          class="astryx-timestamp__hover-card-action">
          <TimestampCopyButton v-if="line.isCopyable" :value="line.value" />
        </span>
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Timestamp/TimestampHoverCard.tsx（EntryRow /
// CopyButton / 卡片渲染部分）

/**
 * @file TimestampHoverCardContent.vue
 * @input lines（已格式化的 tooltip 行）
 * @output 悬停卡片的语义 `<dl>`：可选 label 列 + 值 + （有可复制行时）尾部动作列
 * @position Timestamp 悬停卡片的内容部分；外层浮层与触发器接线在
 *   TimestampHoverCard.vue。拆成两个 SFC 是为了让 `<dl>` 网格类名留在模板里
 *   （parity:css 的可渲染性判定），而外层组件只负责锚定与开关。
 *
 * 官方布局（逐条保留）：
 * - 三列网格 label | value | action，action 列只在至少一行 isCopyable 时保留；
 * - 行用 `display: contents` 让 dt/dd 直接参与网格；
 * - 没有 label 的行用 zoneName（视觉隐藏）作 <dt> 的可访问名；
 * - 有 action 列时 value 跨 value+action 两列（subgrid），复制按钮在行末对齐。
 */

import {computed, defineComponent, h, type Component} from 'vue';
import {VisuallyHidden} from '../VisuallyHidden';
import {IconButton} from '../IconButton';
import {ComponentIcon} from '../Icon';
import {useClipboardCopy} from '../../composables';
import {useComponentTranslator} from '../../i18n';
import {themeProps} from '../../utils';
import type {TimestampTooltipLine} from './Timestamp.types';

defineOptions({name: 'AstryxTimestampHoverCardContent'});

const props = defineProps<{
  /** 逐行内容（官方 `lines`）。 */
  lines: ReadonlyArray<TimestampTooltipLine>;
}>();

/** 官方 gridTemplates：按卡片实际存在的列选模板类。 */
const GRID_CLASS = {
  labelValueAction: 'astryx-timestamp__hover-card--label-value-action',
  labelValue: 'astryx-timestamp__hover-card--label-value',
  valueAction: 'astryx-timestamp__hover-card--value-action',
  value: 'astryx-timestamp__hover-card--value',
} as const;

function hasLabel(line: TimestampTooltipLine): boolean {
  return line.label != null && line.label !== '';
}

/** 只有部分行 labeled 时才保留 label 列；只读卡片不留尾部空档。 */
const hasLabelColumn = computed(() =>
  props.lines.some(line => hasLabel(line)),
);
const hasActionColumn = computed(() =>
  props.lines.some(line => line.isCopyable),
);

const gridClass = computed(() =>
  hasLabelColumn.value && hasActionColumn.value
    ? GRID_CLASS.labelValueAction
    : hasLabelColumn.value
      ? GRID_CLASS.labelValue
      : hasActionColumn.value
        ? GRID_CLASS.valueAction
        : GRID_CLASS.value,
);

/** 复制反馈（官方 COPY_FEEDBACK_MS）：复制后 check 图标保持 1.5s。 */
const COPY_FEEDBACK_MS = 1500;

/**
 * 官方 TimestampHoverCard.tsx 内部的 `CopyButton`：紧凑 ghost IconButton，
 * 把该行的值写进剪贴板，短暂把 copy 图标切成 check，并在 polite live region
 * 播报（只换 aria-label 不可靠）。写入失败的细节不展示。
 *
 * 保持为独立组件：只有 opt-in 复制的行才承担这份状态/计时器/效应。
 */
const TimestampCopyButton: Component = defineComponent({
  name: 'AstryxTimestampCopyButton',
  props: {
    value: {type: String, required: true},
  },
  setup(copyProps) {
    const t = useComponentTranslator();
    const copyFailedLabel = computed(() => t('@astryx.timestamp.copyFailed'));
    const {copy, isCopied, isFailed} = useClipboardCopy({
      announce: () => t('@astryx.timestamp.copied'),
      announceFailure: () => copyFailedLabel.value,
      resetAfterMs: COPY_FEEDBACK_MS,
    });

    return () => {
      // 官方 state={{copied: copied && !copyFailed}}；fallback 图标优先 close。
      const copied = isCopied.value;
      const copyFailed = isFailed.value;
      const tooltip = copyFailed
        ? copyFailedLabel.value
        : t(copied ? '@astryx.timestamp.copied' : '@astryx.timestamp.copy');
      const label = copyFailed
        ? copyFailedLabel.value
        : copied
          ? t('@astryx.timestamp.copied')
          : t('@astryx.timestamp.copyValue', {value: copyProps.value});
      return h(IconButton, {
        variant: 'ghost',
        size: 'sm',
        ...themeProps('timestamp-copy-button'),
        icon: h(ComponentIcon, {
          slot: 'timestamp-copy',
          state: {copied: copied && !copyFailed},
          fallback: {
            icon: copyFailed ? 'close' : copied ? 'check' : 'copy',
            size: 'sm',
          },
          color: 'inherit',
        }),
        // 提示保持短；静止时由 label 带着完整值（供辅助技术读出）。
        tooltip,
        label,
        onClick: () => {
          void copy(copyProps.value);
        },
      });
    };
  },
});
</script>
