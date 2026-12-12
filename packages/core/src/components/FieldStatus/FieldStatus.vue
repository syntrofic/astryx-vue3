<template>
  <div ref="rootEl" v-bind="rootProps()">
    <span v-if="variant === 'detached'" class="astryx-field-status__content">
      <span class="astryx-field-status__icon">
        <Icon
          :icon="statusIcon"
          size="sm"
          color="inherit"
          v-bind="iconThemeProps" />
      </span>
      <span><component :is="renderMessage" /></span>
    </span>
    <template v-else><component :is="renderMessage" /></template>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/FieldStatus/FieldStatus.tsx（263 行）

/**
 * @file FieldStatus.vue
 * @input props: type / message / variant（默认 attached）/ xstyle
 * @output `<div class="astryx-field-status" data-type data-variant>`：
 *   - attached：只渲染消息文本（状态图形在上方输入框上）；
 *   - detached：消息前带状态图标（装饰性 `aria-hidden`，状态已由文字表达）；
 *   入场动画（useEntryAnimation slideDown）与 live region 播报。
 * @position 表单族状态消息框；Field / InputGroup / Switch / CheckboxInput 共用。
 *
 * DOM 契约（与官方 SSR 逐字符一致）：
 * - 根：`astryx-field-status` + `data-type="warning|error|success"` +
 *   `data-variant="attached|detached"`（官方 themeProps('field-status', {type, variant})）；
 * - detached 内层：content span > icon span（内部类）+ 一个 `Icon`，其 span 带
 *   `data-type` 与 `astryx-field-status-icon` 稳定主题 target（官方
 *   themeProps('field-status-icon', {type})）；
 * - attached 不渲染图标（避免与输入框上的状态图标重复）。
 *
 * 播报：走常驻 live region（error assertive，其余 polite），不在元素上加
 * role/aria-live（条件挂载的 live region 不可靠）。
 *
 * `id`、ARIA、data 与原生事件透传根元素。
 */
import {withTextDirection} from '../../utils/textDirection';
import {computed, normalizeStyle, useAttrs, useTemplateRef, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle, type ClassInput} from '../../utils';
import {Icon} from '../Icon';
import type {IconName} from '../Icon';
import {useEntryAnimation} from './useEntryAnimation';
import {useFieldStatusAnnouncement} from './useFieldStatusAnnouncement';
import type {FieldStatusProps} from './FieldStatus.types';
import type {InputStatusType} from '../Field/types';

defineOptions({name: 'AstryxFieldStatus', inheritAttrs: false});

const renderMessage = () => withTextDirection(props.message);
const props = withDefaults(defineProps<FieldStatusProps>(), {
  variant: 'attached',
});

/** 官方 statusIconMap：input 控件上的状态图形与本消息框使用同一映射。 */
const statusIconMap: Record<InputStatusType, IconName> = {
  warning: 'warning',
  error: 'error',
  success: 'success',
};

const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});

const iconThemeProps = computed(() =>
  themeProps('field-status-icon', {type: props.type}),
);

const statusIcon = computed(() => statusIconMap[props.type]);

const entryClass = useEntryAnimation('slideDown');

function rootProps() {
  const {class: callerClass, style: callerStyle, ...rest} = attrs;
  const theme = themeProps('field-status', {type: props.type, variant: props.variant});
  return {
    ...rest,
    ...theme,
    class: cx(theme.class, entryClass.value, props.className, callerClass as ClassInput),
    style: toStyle(props.xstyle,
      callerStyle == null ? undefined : normalizeStyle([callerStyle]) as CSSProperties),
  };
}

// 官方 `useFieldStatusAnnouncement(message, type)`：挂载即播报，消息/类型变化再播报。
useFieldStatusAnnouncement(
  () => props.message,
  () => props.type,
);
</script>

<style>
@import './entryAnimation.css';

@layer astryx-base {
  /* 官方 styles.base（逐条翻译）。forced-colors 的 outline 在 media 内。 */
  .astryx-field-status {
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    /* 校验消息常用未断行的值（地址、URL）：允许在字段宽度内换行（WCAG 2.2 SC 1.4.10）。 */
    overflow-wrap: anywhere;
    /* 文本内部同样 anywhere（Text FR3）。 */
    --_astryx-text-overflow-wrap: anywhere;
  }

  /* 官方 base 的 forced-colors 边界：状态填充被替换为 Canvas 时仍保留形状。 */
  @media (forced-colors: active) {
    .astryx-field-status {
      outline-width: 1px;
      outline-style: solid;
      outline-color: CanvasText;
      outline-offset: -1px;
    }
  }

  .astryx-field-status[data-variant='attached'] {
    /* 官方 ATTACHED_OVERLAP = var(--_field-status-overlap, var(--spacing-1-5))。 */
    margin-top: calc(-1 * var(--_field-status-overlap, var(--spacing-1-5)));
    padding-top: calc(var(--_field-status-overlap, var(--spacing-1-5)) + var(--spacing-2));
    padding-bottom: var(--spacing-2);
    padding-inline: var(--spacing-2);
    border-end-start-radius: var(--radius-element);
    border-end-end-radius: var(--radius-element);
    /* 重叠只是视觉的：指针事件要穿透到上方控件，不允许状态框抢点击。 */
    pointer-events: none;
  }

  /* The detached box also applies to theme-defined variants. */
  .astryx-field-status:not([data-variant='attached']) {
    margin-top: var(--spacing-1);
    padding-block: var(--spacing-2);
    padding-inline: var(--spacing-2);
    border-radius: var(--radius-element);
  }

  /* 官方 styles.detachedContent / detachedIcon。 */
  .astryx-field-status__content {
    display: flex;
    align-items: flex-start;
    gap: var(--spacing-1);
  }

  .astryx-field-status__icon {
    /* 让图形对齐消息第一行的行盒（而不是 flex 行顶部）。 */
    display: inline-flex;
    align-items: center;
    height: calc(var(--text-supporting-size) * var(--text-supporting-leading));
    flex-shrink: 0;
  }

  /* 官方 colorStyles（themeProps 的 data-type 驱动）。 */
  .astryx-field-status[data-type='warning'] {
    background-color: var(--color-warning-muted);
    color: var(--color-on-warning-muted);
  }

  .astryx-field-status[data-type='error'] {
    background-color: var(--color-error-muted);
    color: var(--color-on-error-muted);
  }

  .astryx-field-status[data-type='success'] {
    background-color: var(--color-success-muted);
    color: var(--color-on-success-muted);
  }

}
</style>
