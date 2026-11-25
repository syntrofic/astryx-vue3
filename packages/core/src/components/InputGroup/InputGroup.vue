<template>
  <Field v-bind="fieldProps">
    <div
      ref="groupEl"
      v-bind="groupBindings()"
      :data-testid="getDataTestId(props)"
      role="group"
      :aria-disabled="resolvedDisabled || undefined"
      :aria-labelledby="labelID"
      :aria-describedby="describedByIDs"
      :class="[groupClasses, className, attrs.class]"
      :style="rootStyle()">
      <slot />
    </div>
  </Field>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/InputGroup/InputGroup.tsx（237 行）

/**
 * @file InputGroup.vue
 * @input props: label / isLabelHidden / description / isDisabled / isOptional /
 *   isRequired / size（默认 md）/ status / labelTooltip / xstyle
 *   slots: default（输入 + 加号）
 * @output 一个 Field 包裹的组容器：`<div role="group" class="astryx-input-group"
 *   data-size data-status aria-labelledby aria-describedby>`；通过
 *   InputGroupContext 向子控件提供 labelID / describedByIDs / size，嵌套组继承
 *   外层禁用状态。
 * @position 输入容器；把 input 与前后缀加号连成一行，焦点成员浮到相邻成员之上
 *   完整显示焦点环。
 *
 * DOM 契约（与官方 SSR 逐节点一致）：
 * - 外层是 Field（group label 用 `<span>`：`isGroupLabel` + `labelID`，
 *   `statusVariant="detached"`；description/status 的 id 并入组容器
 *   `aria-describedby`）；
 * - 组容器自身承载调用方 attrs（官方 `...rest` 在组容器上），始终输出
 *   `data-size`（默认 md），有 status 时输出 `data-status`；
 * - `aria-disabled` 只在禁用时输出；`aria-labelledby` 始终输出。
 *
 * `inheritAttrs: false`：attrs 透传到组容器（不是 Field 根），与官方一致。
 */
import {getDataTestId} from '../../utils/getDataTestId';
import {computed, provide, useAttrs, useId, useTemplateRef, type StyleValue} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {Field} from '../Field';
import {provideSize, useSize} from '../SizeContext';
import {
  InputGroupContext,
  InputGroupInternalContext,
  useInputGroupInternal,
  type InputGroupContextValue,
  type InputGroupInternalContextValue,
} from './InputGroupContext';
import type {InputGroupProps} from './InputGroup.types';

defineOptions({name: 'AstryxInputGroup', inheritAttrs: false});

const props = withDefaults(defineProps<InputGroupProps>(), {
  isLabelHidden: false,
  isDisabled: false,
  isOptional: false,
  isRequired: false,
});

const attrs = useAttrs();
const groupEl = useTemplateRef<HTMLDivElement>('groupEl');
defineExpose({el: groupEl});

/** 嵌套组：内层组继承外层组的禁用状态（官方 InputGroupInternalContext）。 */
const parentInternal = useInputGroupInternal();
const resolvedDisabled = computed(
  () => props.isDisabled || parentInternal.isDisabled,
);

const inputId = useId();
const labelID = useId();
const descriptionID = useId();
const statusMessageId = useId();

const size = useSize(() => props.size, 'md');
provideSize(size);

const describedByIDs = computed(() => {
  const ids = [
    props.description ? descriptionID : null,
    props.status?.message ? statusMessageId : null,
  ].filter((id): id is string => id != null);
  return ids.length > 0 ? ids.join(' ') : undefined;
});

provide(
  InputGroupContext,
  computed<InputGroupContextValue>(() => ({
    isInGroup: true,
    labelID,
    describedByIDs: describedByIDs.value,
  })),
);

provide(
  InputGroupInternalContext,
  computed<InputGroupInternalContextValue>(() => ({
    isDisabled: resolvedDisabled.value,
  })),
);

/** 官方 `themeProps('input-group', {size, status: status?.type ?? null})`。 */
const groupThemeProps = computed(() =>
  themeProps('input-group', {
    size: size.value,
    status: props.status?.type ?? null,
  }),
);

/** 官方 styles.group / sizeStyles / disabled 的类名（内部类，不参与 parity）。 */
const groupClasses = computed(() =>
  cx(
    `astryx-input-group__size--${size.value}`,
    resolvedDisabled.value ? 'astryx-input-group--disabled' : null,
  ),
);

/** Native attrs follow the group element even when its Field wrapper changes. */
function groupBindings() {
  const {class: _class, style: _style, ...rest} = attrs;
  return {...rest, ...groupThemeProps.value};
}

function rootStyle() {
  return [toStyle(props.xstyle), attrs.style as StyleValue];
}

/** 官方 Field props：组 label 不是 `<label>`，aria 关系由 labelID/describedByIDs 组合。 */
const fieldProps = computed(() => ({
  label: props.label,
  isLabelHidden: props.isLabelHidden,
  description: props.description,
  inputID: inputId,
  labelID,
  descriptionID: props.description ? descriptionID : undefined,
  isGroupLabel: true,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  isDisabled: resolvedDisabled.value,
  status: props.status
    ? {
        type: props.status.type,
        message: props.status.message,
        messageID: props.status.message ? statusMessageId : undefined,
      }
    : undefined,
  statusVariant: 'detached' as const,
  labelTooltip: props.labelTooltip,
}));
</script>

<style>
@layer astryx-base {
  /* 官方 styles.group / sizeStyles / disabled。 */
  .astryx-input-group {
    display: inline-flex;
    align-items: stretch;
    background-color: transparent;
  }

  .astryx-input-group__size--sm {
    height: var(--size-element-sm);
  }

  .astryx-input-group__size--md {
    height: var(--size-element-md);
  }

  .astryx-input-group__size--lg {
    height: var(--size-element-lg);
  }

  .astryx-input-group--disabled {
    cursor: default;
    opacity: 0.5;
  }

  /* ==========================================================================
   * 官方 groupStyles.inGroup：组内输入控件（下游把 groupStyles.inGroup 类加在控件
   * wrapper 上；标记 `data-astryx-input-group-item` 用于组边缘规则）。
   * ========================================================================== */
  .astryx-input-group__item--in-group {
    flex: 1;
    min-width: 0;
    height: 100%;
    margin-inline-start: calc(-1 * var(--border-width));
    border-start-start-radius: 0;
    border-end-start-radius: 0;
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }

  .astryx-input-group__item--in-group:first-child {
    margin-inline-start: 0;
    border-start-start-radius: var(--radius-element);
    border-end-start-radius: var(--radius-element);
  }

  /* 最后一个成员（跳过 popover/template/dialog 这类上下文层基础设施）。
     `:nth-last-child(1 of S)` 而非 `:not(:has(~ S))`：全局样式表下 WebKit 的
     兄弟相对 :has() 会二次方重算（ButtonGroup FR3）。 */
  .astryx-input-group__item--in-group:nth-last-child(
      1 of :not([popover]):not(template):not(dialog)
    ) {
    border-start-end-radius: var(--radius-element);
    border-end-end-radius: var(--radius-element);
  }

  /* 输入 wrapper 本已在 z-index 1；聚焦成员再高一层，相邻未聚焦输入不能盖住焦点环。 */
  .astryx-input-group__item--in-group:focus-within {
    z-index: 2;
  }

  /* ==========================================================================
   * 官方 groupStyles.buttonAddon：组内 Button 加号（只在组的直接子成员上生效）。
   * ========================================================================== */
  .astryx-input-group__item--button-addon:where(
      .astryx-input-group > [data-astryx-input-group-item]
    ) {
    height: 100%;
  }

  .astryx-input-group__item--button-addon:where(
      .astryx-input-group > [data-astryx-input-group-item]
    ):not(:first-child) {
    border-start-start-radius: 0;
    border-end-start-radius: 0;
  }

  .astryx-input-group__item--button-addon:where(
      .astryx-input-group > [data-astryx-input-group-item]
    ):not(
      :nth-last-child(1 of :not([popover]):not(template):not(dialog))
    ) {
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }

  /* 键盘焦点环在共享边缘上浮到相邻成员之上。 */
  .astryx-input-group__item--button-addon:where(
      .astryx-input-group > [data-astryx-input-group-item]
    ):focus-visible {
    z-index: 2;
  }
}
</style>
