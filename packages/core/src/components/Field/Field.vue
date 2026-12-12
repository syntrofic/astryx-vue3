<template>
  <div
    v-if="isHorizontalLabels"
    ref="rootEl"
    v-bind="horizontalThemeProps"
    :class="props.className"
    :style="rootStyle">
    <div class="astryx-field__label-align">
      <FieldLabel v-bind="labelProps" />
    </div>
    <div class="astryx-field__input-status">
      <template v-if="description">
        <VisuallyHidden v-if="isLabelHidden" :id="resolvedDescriptionID">
          {{ description }}
        </VisuallyHidden>
        <Text
          v-else
          type="supporting"
          display="block"
          :id="resolvedDescriptionID">
          <component :is="renderDescription" />
        </Text>
      </template>
      <slot />
      <FieldStatus
        v-if="statusNode"
        v-bind="statusNode"
        :class="{'astryx-field__status-layer': statusVariant === 'attached'}" />
    </div>
  </div>

  <div
    v-else
    ref="rootEl"
    v-bind="rootThemeProps"
    :class="[
      props.className,
      hasContainerGap ? 'astryx-field--with-gap' : null,
      width != null ? 'astryx-field--has-width' : null,
    ]"
    :style="rootStyle">
    <FieldLabel v-bind="labelProps" />
    <div
      v-if="statusVariant === 'attached'"
      class="astryx-field__input-status">
      <slot />
      <FieldStatus
        v-if="statusNode"
        v-bind="statusNode"
        class="astryx-field__status-layer" />
    </div>
    <template v-else>
      <slot />
      <FieldStatus v-if="statusNode" v-bind="statusNode" />
    </template>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Field/Field.tsx（363 行）

/**
 * @file Field.vue
 * @input props: label / isLabelHidden / description / inputID / labelID /
 *   isGroupLabel / descriptionID / isOptional / isRequired / isDisabled /
 *   labelIcon / status / labelTooltip / statusVariant / width / xstyle
 *   slots: default（输入/控件）
 * @output 字段外壳：label（FieldLabel）+ 控件槽 + 可选状态消息（FieldStatus）+
 *   FormLayout 的 horizontal-labels 两列布局；statusVariant='tooltip' 时不渲染
 *   消息框，但通过常驻 live region 播报同一消息。
 * @position 表单外壳核心；所有 Field-composed 输入控件（TextInput/TextArea/…）
 *   依赖它。注意：**官方没有 FieldContext** —— label/description/status 的
 *   id/aria 连线全部是显式 props（inputID / labelID / descriptionID /
 *   status.messageID），控件自己把这些 id 放到自己的 `for`/`aria-*` 上。
 *
 * DOM 契约（与官方 SSR 逐节点一致）：
 * - 默认（attached）：根 `<div class="astryx-field">`（+ 未隐藏时列 gap）> label +
 *   `<div class="astryx-field__input-status">`（内部类）> 控件槽 + FieldStatus
 *   （附 `astryx-field__status-layer` 内部类 = 官方 attachedStatusLayer）；
 * - detached / tooltip：根 > label + 控件 + 可选 FieldStatus（无包裹层）；
 * - horizontal-labels：根 `data-layout="horizontal-labels"`（display:contents）>
 *   label 对齐层 + 输入/状态层；description 由 Field 渲染（label 不再带 description）；
 * - width：官方动态样式编译为「类 + 内联 CSS 变量」→ 根内联
 *   `--astryx-field-width`，类规则 `width: var(...)`（ADR-4；数值补 px）。
 */
import {withTextDirection} from '../../utils/textDirection';
import {computed, useTemplateRef} from 'vue';
import type {CSSProperties} from 'vue';
import {toStyle, themeProps} from '../../utils';
import {useDevWarning} from '../../composables';
import {VisuallyHidden} from '../VisuallyHidden';
import {Text} from '../Text';
import FieldLabel from './FieldLabel.vue';
import {FieldStatus} from '../FieldStatus';
import {useFieldStatusAnnouncement} from '../FieldStatus';
import {useFormLayoutContext} from '../FormLayout';
import type {FieldProps} from './Field.types';
import type {FieldStatusInput, FieldStatusType} from './Field.types';

defineOptions({name: 'AstryxField', inheritAttrs: true});

const renderDescription = () => withTextDirection(props.description);
const props = withDefaults(defineProps<FieldProps>(), {
  isLabelHidden: false,
  isGroupLabel: false,
  isOptional: false,
  isRequired: false,
  isDisabled: false,
  statusVariant: 'attached',
});

const formLayout = useFormLayoutContext();
const isHorizontalLabels = computed(
  () => formLayout.value.direction === 'horizontal-labels',
);

const resolvedDescriptionID = computed(
  () =>
    props.descriptionID ??
    (props.description ? `${props.inputID}-desc` : undefined),
);
const resolvedMessageID = computed(
  () =>
    props.status?.messageID ??
    (props.status?.message ? `${props.inputID}-status` : undefined),
);

useDevWarning(
  'Field',
  'isOptional and isRequired are mutually exclusive. isOptional takes precedence.',
  () => props.isOptional && props.isRequired,
);

/** 官方 `themeProps('field')`（默认模式无 data 属性）。 */
const rootThemeProps = computed(() => themeProps('field'));

/** 官方 horizontal-labels 的 `themeProps('field', {layout: 'horizontal-labels'})`。 */
const horizontalThemeProps = computed(() =>
  themeProps('field', {layout: 'horizontal-labels'}),
);

/** 官方 `!isLabelHidden && styles.containerGap`：只有可见 label 才加列 gap。 */
const hasContainerGap = computed(() => !props.isLabelHidden);

/** 官方 dynamicStyles.width(width)：数值按 px，字符串原样（ADR-4）。 */
const rootStyle = computed<CSSProperties | undefined>(() => {
  const width = props.width;
  const widthStyle =
    width == null
      ? undefined
      : ({
          '--astryx-field-width':
            typeof width === 'number' ? `${width}px` : String(width),
        } as CSSProperties);
  return toStyle(widthStyle, props.xstyle);
});

/** FieldLabel props：horizontal-labels 下 description 由 Field 自己渲染。 */
const labelProps = computed(() => ({
  label: props.label,
  inputID: props.inputID,
  labelID: props.labelID,
  isGroupLabel: props.isGroupLabel,
  isLabelHidden: props.isLabelHidden,
  isDisabled: props.isDisabled,
  isOptional: props.isOptional,
  isRequired: props.isRequired,
  labelIcon: props.labelIcon,
  labelTooltip: props.labelTooltip,
  description: isHorizontalLabels.value ? undefined : props.description,
  descriptionID: isHorizontalLabels.value
    ? undefined
    : resolvedDescriptionID.value,
}));

/**
 * 官方：`'tooltip'` variant 不渲染消息框，但要在同一通道/时机播报 ——
 * 「placement 只改变消息显示位置，不改变读屏用户是否听到」。
 */
useFieldStatusAnnouncement(
  () => (props.statusVariant === 'tooltip' ? props.status?.message : undefined),
  () => props.status?.type as FieldStatusType | undefined,
);

/** 官方 statusNode 的条件：有 message 且不是 tooltip placement。 */
const statusNode = computed<{
  type: FieldStatusType;
  message: string;
  id?: string;
  variant: 'attached' | 'detached' | 'tooltip';
} | null>(() => {
  const status: FieldStatusInput | undefined = props.status;
  if (!status?.message || props.statusVariant === 'tooltip') return null;
  return {
    type: status.type,
    message: status.message,
    id: resolvedMessageID.value,
    variant: props.statusVariant,
  };
});
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 styles.container / containerGap / horizontalLabels /
   * horizontalLabelAlign / inputStatusWrapper / attachedStatusLayer
   * ========================================================================== */
  .astryx-field {
    display: flex;
    flex-direction: column;
    /* Field 根是局部层叠边界（AST-027）：输入 wrapper 的 z-index(1) 与附加状态层
       的 -1 只在这个 surface 内排序；否则 detached/tooltip 字段会与页面级层叠竞争。 */
    isolation: isolate;
    /* Field 根是行/网格实际测量尺寸的 flex 项。自动最小尺寸会让行无法收缩（原生
       input 的 ~20ch、Selector 的完整值），手机上整行溢出；reset 让整行可收缩。 */
    min-width: 0;
  }

  .astryx-field--with-gap {
    gap: var(--spacing-1);
  }

  /* horizontal-labels：根不占布局位，label 与输入各自成为父级 grid 的项。 */
  .astryx-field[data-layout='horizontal-labels'] {
    display: contents;
  }

  .astryx-field__label-align {
    /* label 文本与输入文本对齐：匹配输入 wrapper 的顶部边框 + 顶部内边距。
       单行输入与 textarea 都适用（label 保持顶部对齐，而非垂直居中）。 */
    padding-top: calc(var(--border-width) + var(--spacing-1));
  }

  .astryx-field__input-status {
    display: flex;
    flex-direction: column;
    isolation: isolate;
    /* 让附加的 FieldStatus 伸到控件下半部分后面。半高是 CSS 能渲染的最大有效圆角
       （即使主题用 --radius-full 的 pill 值）。 */
    --_field-status-overlap: calc(var(--size-element-md) / 2);
  }

  .astryx-field__input-status:has(> [data-size='sm']) {
    --_field-status-overlap: calc(var(--size-element-sm) / 2);
  }

  .astryx-field__input-status:has(> [data-size='lg']) {
    --_field-status-overlap: calc(var(--size-element-lg) / 2);
  }

  /* 官方 styles.attachedStatusLayer：把重叠背景压到输入与自定义控件之下。 */
  .astryx-field__status-layer {
    position: relative;
    z-index: -1;
  }

  /* 官方 dynamicStyles.width(width)：动态值走「类 + 内联变量」（ADR-4）。 */
  .astryx-field--has-width {
    width: var(--astryx-field-width);
  }

  /* ==========================================================================
   * 共享 input 家族样式（官方 inputStyles.stylex.ts / inputDisabledFocus.ts /
   * InputClearButton）。规范副本：同目录 inputStyles.css（下游输入组件 @import 它）。
   * 这里内联同一份声明，因为 parity:css 的 L3 只读取组件目录下 .vue 的 <style>。
   * ========================================================================== */

    /* ==========================================================================
     * 官方 inputWrapperStyles.base
     *
     * 合成排他性（StyleX 整对象替换，spec:AST-085 FR6 家族）：官方组件按
     * `stylex.props(base, …, disabled, inputDisabledFocusStyles.*)` 合成时，
     * 后出现的 `borderColor` / `boxShadow` 对象**整体替换** base 的同名属性——
     * base 的 `:focus-within` accent 边框/焦点环与 `:hover` 悬停阴影随之消失，
     * 只剩各 ring 对象自己的恢复条件（`:has(…)` / `:focus-visible` /
     * `:focus-within` / `:has(input:focus)`）。`pointerRestoredFocus`（焦点随
     * 指针输入返回 trigger）同理整对象替换。扁平 CSS 无法表达整对象替换，
     * 因此 base 的三条状态规则用 `:where(:not(…))` 排除这些替换标记类
     * （`:where()` 零特异度，规则特异度与官方原子类保持一致）。
     * ========================================================================== */
    .astryx-field-input__box {
      box-sizing: border-box;
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: var(--spacing-2);
      padding-block: var(--spacing-1);
      padding-inline: var(--spacing-2);
      border-width: var(--border-width);
      border-style: solid;
      border-color: var(--color-border-control);
      --_field-radius: var(--radius-element);
      border-radius: var(--_field-radius);
      background-color: var(--color-background-surface);
      transition-property: border-color, box-shadow;
      transition-duration: var(--duration-fast);
      transition-timing-function: var(--ease-standard);
      box-shadow: none;
      outline: none;
    }

    .astryx-field-input__box:focus-within:where(
        :not(
          .astryx-field-input__ring,
          .astryx-field-input__ring--nested,
          .astryx-field-input__ring--self,
          .astryx-field-input__ring--within,
          .astryx-field-input__ring--input-focus,
          .astryx-field-input__box--pointer-restored-focus
        )
      ) {
      border-color: var(--color-accent);
      box-shadow: inset 0px 0px 0px 2px var(--color-accent-muted);
    }

    @media (forced-colors: active) {
      .astryx-field-input__box:focus-within:where(
          :not(
            .astryx-field-input__ring,
            .astryx-field-input__ring--nested,
            .astryx-field-input__ring--self,
            .astryx-field-input__ring--within,
            .astryx-field-input__ring--input-focus,
            .astryx-field-input__box--pointer-restored-focus
          )
        ) {
        border-color: Highlight;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .astryx-field-input__box {
        transition-duration: 0s;
      }
    }

    @media (hover: hover) {
      /* 排除列表同样覆盖 inputStatusHoverShadowStyles 的三个类：官方该对象
       * 整对象替换 base 的 boxShadow（inputStyles.stylex.ts:180-183 注释：
       * "This boxShadow replaces the base one whole"），base 的悬停阴影在
       * 状态悬停变体下同样不存在（换成 --shadow-inset-* 版本）。 */
      .astryx-field-input__box:hover:not(:focus-within):where(
          :not(:disabled, [aria-disabled='true'])
        ):where(
          :not(
            .astryx-field-input__ring,
            .astryx-field-input__ring--nested,
            .astryx-field-input__ring--self,
            .astryx-field-input__ring--within,
            .astryx-field-input__ring--input-focus,
            .astryx-field-input__box--pointer-restored-focus,
            .astryx-field-input__box--status-hover-warning,
            .astryx-field-input__box--status-hover-error,
            .astryx-field-input__box--status-hover-success
          )
        ) {
        box-shadow: inset 0px 0px 0px 2px color-mix(in srgb, var(--color-border-control) 30%, transparent);
      }
    }

    /* 官方 inputWrapperStyles.disabled */
    .astryx-field-input__box--disabled {
      cursor: default;
      opacity: 0.5;
      border-color: var(--color-border-control);
      box-shadow: none;
    }

    /* 官方 inputWrapperStyles.textField：粗指针下立即显示焦点外观（不做淡入）。 */
    .astryx-field-input__box--text-field {
      transition-duration: var(--duration-fast);
    }

    @media (prefers-reduced-motion: reduce) {
      .astryx-field-input__box--text-field {
        transition-duration: 0s;
      }
    }

    @media (pointer: coarse) {
      .astryx-field-input__box--text-field {
        transition-duration: 0s;
      }
    }

    /* ==========================================================================
     * 官方 selectorPresentationStyles.pointerRestoredFocus（Selector /
     * MultiSelector 共用，上游 src/Selector/selectorPresentation.stylex.ts）：
     * 指针输入下关闭面板、焦点返回 trigger 时整对象替换 base 的
     * borderColor / boxShadow / outline——静态值没有任何状态键，
     * 焦点环与悬停阴影一并消失。上面的 base 状态规则已用 `:where(:not(…))`
     * 排除本类；此处声明排在状态规则之前（官方合成序中 status 对象在
     * pointerRestoredFocus 之后，平级并列时 status 获胜）。
     * ========================================================================== */
    .astryx-field-input__box--pointer-restored-focus {
      border-color: var(--color-border-control);
      box-shadow: none;
      outline-width: 0;
      outline-style: none;
    }

    /* ==========================================================================
     * 官方 inputRowSizeStyles：单行输入的高度 = max(尺寸令牌, 有边框的正文行高)
     * ========================================================================== */
    .astryx-field-input__box--size-sm {
      height: max(var(--size-element-sm), calc(var(--text-body-size) * var(--text-body-leading) + 2 * var(--border-width)));
    }

    .astryx-field-input__box--size-md {
      height: max(var(--size-element-md), calc(var(--text-body-size) * var(--text-body-leading) + 2 * var(--border-width)));
    }

    .astryx-field-input__box--size-lg {
      height: max(var(--size-element-lg), calc(var(--text-body-size) * var(--text-body-leading) + 2 * var(--border-width)));
    }

    @media (pointer: coarse) {
      @supports (-webkit-touch-callout: none) {
        .astryx-field-input__box--size-sm {
          height: max(var(--size-element-sm), calc(max(1rem, var(--text-body-size)) * var(--text-body-leading) + 2 * var(--border-width)));
        }

        .astryx-field-input__box--size-md {
          height: max(var(--size-element-md), calc(max(1rem, var(--text-body-size)) * var(--text-body-leading) + 2 * var(--border-width)));
        }

        .astryx-field-input__box--size-lg {
          height: max(var(--size-element-lg), calc(max(1rem, var(--text-body-size)) * var(--text-body-leading) + 2 * var(--border-width)));
        }
      }
    }

    /* A fine-pointer NumberInput reserves both stepper icons and their divider. */
    @media not all and (pointer: coarse) {
      .astryx-field-input__box--size-sm.astryx-field-input__box--steppers {
        height: max(var(--size-element-sm), calc(var(--text-body-size) * var(--text-body-leading) + 2 * var(--border-width)), calc(2 * 0.75rem + var(--border-width) + 2 * var(--border-width)));
      }
      .astryx-field-input__box--size-md.astryx-field-input__box--steppers {
        height: max(var(--size-element-md), calc(var(--text-body-size) * var(--text-body-leading) + 2 * var(--border-width)), calc(2 * 0.75rem + var(--border-width) + 2 * var(--border-width)));
      }
      .astryx-field-input__box--size-lg.astryx-field-input__box--steppers {
        height: max(var(--size-element-lg), calc(var(--text-body-size) * var(--text-body-leading) + 2 * var(--border-width)), calc(2 * 0.75rem + var(--border-width) + 2 * var(--border-width)));
      }
    }

    /* Selector and MultiSelector use the label line, not the body text line. */
    .astryx-field-input__box.astryx-field-input__selector-line--sm {
      line-height: max(min(var(--spacing-5), max(var(--size-element-sm) - 2 * var(--border-width), 1.5em)), 20px, 1rem);
      padding-block: calc((var(--size-element-sm) - max(min(var(--spacing-5), max(var(--size-element-sm) - 2 * var(--border-width), 1.5em)), 20px, 1rem) - 2 * var(--border-width)) / 2);
    }
    .astryx-field-input__selector-row--sm {
      height: max(var(--size-element-sm), max(min(var(--spacing-5), max(var(--size-element-sm) - 2 * var(--border-width), 1.5em)), 20px, 1rem) + 2 * var(--border-width));
    }
    .astryx-field-input__box.astryx-field-input__selector-line--md {
      line-height: max(min(var(--spacing-5), max(var(--size-element-md) - 2 * var(--border-width), 1.5em)), 20px, 1rem);
      padding-block: calc((var(--size-element-md) - max(min(var(--spacing-5), max(var(--size-element-md) - 2 * var(--border-width), 1.5em)), 20px, 1rem) - 2 * var(--border-width)) / 2);
    }
    .astryx-field-input__selector-row--md {
      height: max(var(--size-element-md), max(min(var(--spacing-5), max(var(--size-element-md) - 2 * var(--border-width), 1.5em)), 20px, 1rem) + 2 * var(--border-width));
    }
    .astryx-field-input__box.astryx-field-input__selector-line--lg {
      line-height: max(min(var(--spacing-5), max(var(--size-element-lg) - 2 * var(--border-width), 1.5em)), 20px, 1rem);
      padding-block: calc((var(--size-element-lg) - max(min(var(--spacing-5), max(var(--size-element-lg) - 2 * var(--border-width), 1.5em)), 20px, 1rem) - 2 * var(--border-width)) / 2);
    }
    .astryx-field-input__selector-row--lg {
      height: max(var(--size-element-lg), max(min(var(--spacing-5), max(var(--size-element-lg) - 2 * var(--border-width), 1.5em)), 20px, 1rem) + 2 * var(--border-width));
    }
    .astryx-field-input__box.astryx-field-input__selector-line--uncapped {
      line-height: max(var(--spacing-5), 20px, 1rem);
    }

    /* ==========================================================================
     * 官方 inputStatusBorderStyles：状态边框色（focus-within 保持状态色）
     * ========================================================================== */
    .astryx-field-input__box--status-warning {
      border-color: var(--color-border-warning);
    }

    .astryx-field-input__box--status-error {
      border-color: var(--color-border-error);
    }

    .astryx-field-input__box--status-success {
      border-color: var(--color-border-success);
    }

    .astryx-field-input__box--status-warning:focus-within {
      border-color: var(--color-border-warning);
    }

    .astryx-field-input__box--status-error:focus-within {
      border-color: var(--color-border-error);
    }

    .astryx-field-input__box--status-success:focus-within {
      border-color: var(--color-border-success);
    }

    @media (forced-colors: active) {
      .astryx-field-input__box--status-warning:focus-within,
      .astryx-field-input__box--status-error:focus-within,
      .astryx-field-input__box--status-success:focus-within {
        border-color: Highlight;
      }
    }

    /* ==========================================================================
     * 官方 inputStatusHoverShadowStyles：状态悬停阴影（保留 base 焦点环）
     * ========================================================================== */
    @media (hover: hover) {
      .astryx-field-input__box--status-hover-warning:hover:not(
          :focus-within
        ):where(:not(:disabled, [aria-disabled='true'])) {
        box-shadow: var(--shadow-inset-warning);
      }

      .astryx-field-input__box--status-hover-error:hover:not(
          :focus-within
        ):where(:not(:disabled, [aria-disabled='true'])) {
        box-shadow: var(--shadow-inset-error);
      }

      .astryx-field-input__box--status-hover-success:hover:not(
          :focus-within
        ):where(:not(:disabled, [aria-disabled='true'])) {
        box-shadow: var(--shadow-inset-success);
      }
    }

    .astryx-field-input__box--status-hover-warning:focus-within,
    .astryx-field-input__box--status-hover-error:focus-within,
    .astryx-field-input__box--status-hover-success:focus-within {
      box-shadow: inset 0px 0px 0px 2px var(--color-accent-muted);
    }

    /* ==========================================================================
     * 官方 inputStatusFocusWithinStyles / inputStatusFocusStyles
     * ========================================================================== */
    .astryx-field-input__box--status-focus-within-warning:focus-within {
      border-color: var(--color-border-warning);
    }

    .astryx-field-input__box--status-focus-within-error:focus-within {
      border-color: var(--color-border-error);
    }

    .astryx-field-input__box--status-focus-within-success:focus-within {
      border-color: var(--color-border-success);
    }

    @media (forced-colors: active) {
      .astryx-field-input__box--status-focus-within-warning:focus-within,
      .astryx-field-input__box--status-focus-within-error:focus-within,
      .astryx-field-input__box--status-focus-within-success:focus-within {
        border-color: Highlight;
      }
    }

    .astryx-field-input__box--status-focus-warning:focus {
      border-color: var(--color-border-warning);
    }

    .astryx-field-input__box--status-focus-error:focus {
      border-color: var(--color-border-error);
    }

    .astryx-field-input__box--status-focus-success:focus {
      border-color: var(--color-border-success);
    }

    /* ==========================================================================
     * 官方 inputDisabledFocusStyles：禁用态的焦点环恢复（spec:AST-085 FR6）
     * ========================================================================== */
    .astryx-field-input__ring {
      border-color: var(--color-border-control);
      box-shadow: none;
    }

    .astryx-field-input__ring:has(> [aria-disabled='true']:focus-visible) {
      border-color: var(--color-accent);
      box-shadow: inset 0px 0px 0px 2px var(--color-accent-muted);
    }

    @media (forced-colors: active) {
      .astryx-field-input__ring:has(
          > [aria-disabled='true']:focus-visible
        ) {
        border-color: Highlight;
      }
    }

    .astryx-field-input__ring--nested {
      border-color: var(--color-border-control);
      box-shadow: none;
    }

    .astryx-field-input__ring--nested:has(
        input[aria-disabled='true']:focus-visible
      ) {
      border-color: var(--color-accent);
      box-shadow: inset 0px 0px 0px 2px var(--color-accent-muted);
    }

    @media (forced-colors: active) {
      .astryx-field-input__ring--nested:has(
          input[aria-disabled='true']:focus-visible
        ) {
        border-color: Highlight;
      }
    }

    .astryx-field-input__ring--self {
      border-color: var(--color-border-control);
      box-shadow: none;
    }

    .astryx-field-input__ring--self:focus-visible {
      border-color: var(--color-accent);
      box-shadow: inset 0px 0px 0px 2px var(--color-accent-muted);
    }

    @media (forced-colors: active) {
      .astryx-field-input__ring--self:focus-visible {
        border-color: Highlight;
      }
    }

    .astryx-field-input__ring--within {
      border-color: var(--color-border-control);
      box-shadow: none;
    }

    .astryx-field-input__ring--within:focus-within {
      border-color: var(--color-accent);
      box-shadow: inset 0px 0px 0px 2px var(--color-accent-muted);
    }

    @media (forced-colors: active) {
      .astryx-field-input__ring--within:focus-within {
        border-color: Highlight;
      }
    }

    .astryx-field-input__ring--input-focus {
      border-color: var(--color-border-control);
      box-shadow: none;
    }

    .astryx-field-input__ring--input-focus:has(input:focus) {
      border-color: var(--color-accent);
      box-shadow: inset 0px 0px 0px 2px var(--color-accent-muted);
    }

    @media (forced-colors: active) {
      .astryx-field-input__ring--input-focus:has(input:focus) {
        border-color: Highlight;
      }
    }

    /* ==========================================================================
     * 官方 InputClearButton 的 styles.button + 主题 target 稳定类
     * ========================================================================== */
    .astryx-input-clear-button {
      height: 20px;
      flex-shrink: 0;
    }

}
</style>
