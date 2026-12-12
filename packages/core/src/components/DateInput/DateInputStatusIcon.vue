<template>
  <template v-if="!shouldRenderIcon"></template>
  <Icon
    v-else-if="!hasTooltip"
    :icon="statusIconName"
    size="md"
    :color="status!.type"
    v-bind="statusIconTheme" />
  <template v-else>
    <button
      ref="buttonRef"
      type="button"
      class="astryx-date-input__status-button"
      :aria-label="statusButtonLabel"
      :aria-describedby="tooltipId"
      @click="handleClick"
      @blur="handleBlur">
      <Icon
        :icon="statusIconName"
        size="md"
        :color="status!.type"
        v-bind="statusIconTheme" />
    </button>
    <Tooltip
      ref="tooltipRef"
      :id="tooltipId"
      :anchor="buttonRef"
      :content="withTextDirection(status?.message)"
      placement="above"
      :is-enabled="hasTooltip"
      @update:open="handleTooltipOpenChange" />
  </template>
</template>

<script setup lang="ts">
import {withTextDirection} from '../../utils/textDirection';
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useInputStatusIcon.tsx（200 行）

/**
 * @file DateInputStatusIcon.vue
 * @input status / statusVariant / isInGroup / tooltipID
 * @output 输入盒内的状态 affordance：
 *   - `attached`（以及 `tooltip` 无 message）：普通、非交互的状态图标；
 *   - `tooltip` 且有 message：可聚焦的 `<button>` + info-tip tooltip（hover/焦点
 *     预览、触摸 tap 钉住、Escape 关闭），可访问名为状态类型；
 *   - `detached` / 无 status / InputGroup 内：不渲染（组或消息框自带图标）。
 * @position DateInput 三个表面（typed / native / touch）共用的状态图标实现，
 *   对应官方的 `useInputStatusIcon` hook（DateInput 只用到 size='md'）。
 *
 * 官方语义保留：
 * - `hasTooltip = statusVariant === 'tooltip' && !!status.message`；
 * - tooltip 层 id（= `tooltip.describedBy`）由父级传给输入框的
 *   `aria-describedby`，因此只有 tooltip 表面真实存在时才连线；
 * - touch（`(hover: none)`）上点击切换钉住，Escape / blur 交回 hover/focus 控制；
 * - `styles.statusButton` 的 focus ring offset 为 2px（不是共享的 3px，因为按钮
 *   在字段内部，标准 offset 会让环压到字段边框）。
 */

import {computed, ref, watch} from 'vue';
import {themeProps} from '../../utils';
import {Icon, type IconName} from '../Icon';
import {Tooltip} from '../Tooltip';
import type {FieldStatusPlacement} from '../Field';
import type {InputStatus, InputStatusType} from '../Field/types';
import {useDateInputStrings} from './DateInput.strings';

defineOptions({name: 'AstryxDateInputStatusIcon', inheritAttrs: false});

const props = withDefaults(
  defineProps<{
    status?: InputStatus;
    statusVariant?: FieldStatusPlacement;
    isInGroup?: boolean;
    /** 状态 tooltip 层 id（父级生成，供输入框 aria-describedby 引用）。 */
    tooltipId: string;
  }>(),
  {
    status: undefined,
    statusVariant: 'attached',
    isInGroup: false,
  },
);

const strings = useDateInputStrings();

/** 官方 `STATUS_ICON` 映射（与 detached 消息框的 leading icon 一致）。 */
const STATUS_ICON: Record<InputStatusType, IconName> = {
  warning: 'warning',
  error: 'error',
  success: 'success',
};

const statusIconName = computed<IconName>(() =>
  props.status ? STATUS_ICON[props.status.type] : 'error',
);

const statusIconTheme = computed(() =>
  themeProps('input-status-icon', {
    size: 'md',
    status: props.status?.type,
  }),
);

const hasTooltip = computed(
  () => props.statusVariant === 'tooltip' && !!props.status?.message,
);

/** 组内由组拥有状态渲染；detached 的消息框自带图标。 */
const shouldRenderIcon = computed(
  () =>
    props.status != null &&
    !props.isInGroup &&
    props.statusVariant !== 'detached',
);

const statusButtonLabel = computed(() =>
  props.status ? strings.statusButton[props.status.type] : '',
);

const buttonRef = ref<HTMLButtonElement | null>(null);

/**
 * 触摸 tap 钉住：非受控 Tooltip 由本组件命令式 show/hide 驱动（官方
 * `useState<boolean | undefined>` + 受控 isOpen 的等价语义；Vue Tooltip 的
 * 受控性在 setup 时确定，不能用运行中出现的 boolean 切换受控）。
 */
const pinned = ref(false);

const tooltipRef = ref<{
  show: () => void;
  hide: () => void;
} | null>(null);

function handleClick(): void {
  // 官方：仅 hover-less 设备接管点击；hover 设备由指针 hover / 键盘焦点驱动。
  if (!buttonRef.value?.ownerDocument.defaultView?.matchMedia?.('(hover: none)').matches) return;
  if (pinned.value) {
    pinned.value = false;
    tooltipRef.value?.hide();
    return;
  }
  tooltipRef.value?.show();
  pinned.value = true;
}

function handleBlur(): void {
  pinned.value = false;
}

function handleTooltipOpenChange(isOpen: boolean): void {
  if (!isOpen) pinned.value = false;
}

// 官方：tap 打开的 tooltip 按 Escape 交回非受控（useTooltip 在非受控时自己
// 处理 Escape，这里只清理钉住状态）。
function onKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && pinned.value) {
    pinned.value = false;
    tooltipRef.value?.hide();
  }
}
watch(buttonRef, (button, _, onCleanup) => {
  pinned.value = false;
  if (!button) return;
  const doc = button.ownerDocument;
  doc.addEventListener('keydown', onKeyDown);
  onCleanup(() => doc.removeEventListener('keydown', onKeyDown));
}, {flush: 'post'});
</script>

<style>
@layer astryx-base {
  /* 官方 useInputStatusIcon styles.statusButton 逐条翻译。
     该样式来自 `src/hooks/useInputStatusIcon.tsx`（不在 DateInput spec 的
     style key 内）；属性名与 DateInput 自身声明集重合，因此不产生 L3 多余声明。 */
  .astryx-date-input__status-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: inherit;
    cursor: pointer;
    pointer-events: auto;
    border-radius: var(--radius-full);
  }

  .astryx-date-input__status-button:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* 官方 focusOutlineStyles.focusVisible + 按钮自身 outline-offset: 2px。 */
  .astryx-date-input__status-button {
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }

  .astryx-date-input__status-button:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: 2px;
  }
}
</style>
