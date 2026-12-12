<template>
  <component
    :is="tag"
    ref="root"
    :role="noteRole"
    :aria-label="ariaLabel"
    v-bind="rootAttrs"
    :class="rootClass()">
    <template v-if="variant === 'number'">{{ number }}</template>
    <template v-else>
      <span v-if="hasIcon()" aria-hidden="true" class="astryx-citation__icon-wrap">
        <IconDefaultSizeProvider v-if="$slots.icon" value="sm"><slot name="icon" /></IconDefaultSizeProvider>
        <CitationIcon v-else-if="iconNode != null" />
        <img v-else-if="imageSrc != null" :src="imageSrc" alt="" class="astryx-citation__icon" />
      </span>
      <span class="astryx-citation__label-text">{{ title }}</span>
    </template>
  </component>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Citation/Citation.tsx（305 行）

/**
 * @file Citation.vue
 * @input props: source（title/url/src/icon）/ number / variant / xstyle
 * @output `<a>`（安全 URL）或 `<span>`：role=doc-noteref / group、
 *   aria-label="Citation {number}: {title}"、title，class="astryx-citation"
 *   data-variant；label 变体渲染可选 icon 容器 + labelText；number 变体渲染序号。
 * @position 行内引用标记实现。
 *
 * 行为逐条对齐官方：
 * - 仅安全 URL 渲染链接（target=_blank rel="noopener noreferrer" + title）；
 *   否则 span + role="group"；
 * - title 缺省回退 String(number)，可访问名称使用活动 locale；
 * - icon：非字符串节点原样渲染；字符串按图片 URL（向后兼容 favicon）渲染 `<img alt="">`；
 * - label 变体有 icon 时左内边距更小（labelWithIcon）。
 */

import {computed, defineComponent, useAttrs, useSlots, useTemplateRef} from 'vue';
import {devPropError} from '../../composables/devWarning';
import {useElementRef} from '../../composables/useMergedRefs';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Citation/Citation.generated';
import {cx, themeProps, toStyle, type XStyle} from '../../utils';
import {isSafeUrl} from '../../utils/safeUrl';
import {IconDefaultSizeProvider, renderIconSlot} from '../Icon';
import {resolveAnchor} from '../Layer/resolveAnchor';
import type {CitationProps} from './Citation.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxCitation', inheritAttrs: false});

const props = withDefaults(defineProps<CitationProps>(), {
  variant: 'label',
  xstyle: undefined,
});

const slots = useSlots();
const attrs = useAttrs();
const t = useComponentTranslator();
const root = useTemplateRef<HTMLElement>('root');
const element = computed(() => resolveAnchor(root.value));
defineExpose({el: element});
useElementRef(() => root.value, () => props.elementRef);

const source = computed(() => {
  if (import.meta.env.DEV && props.source == null) {
    throw devPropError('Citation', 'source',
      "is required, for example source={{title: 'Annual report', url: 'https://example.com/report'}}. Citation does not read children.");
  }
  return props.source;
});
const title = computed(() => source.value?.title ?? String(props.number));
const href = computed(() => {
  const url = source.value?.url;
  return url != null && isSafeUrl(url) ? url : undefined;
});
const tag = computed(() => (href.value ? 'a' : 'span'));
const noteRole = computed(() => (href.value ? 'doc-noteref' : 'group'));
const ariaLabel = computed(() => t('@astryx.citation.label', {number: props.number, title: title.value}));

const iconNode = computed(() =>
  source.value?.icon != null && typeof source.value.icon !== 'string'
    ? source.value.icon
    : null,
);
const imageSrc = computed(() =>
  source.value?.src ?? (typeof source.value?.icon === 'string' ? source.value.icon : undefined),
);
function hasIcon(): boolean {
  return props.variant !== 'number' && (slots.icon != null || iconNode.value != null || imageSrc.value != null);
}
const CitationIcon = defineComponent({
  setup: () => () => renderIconSlot(iconNode.value, {size: 'sm'}),
});

const linkAttrs = computed(() => {
  if (!href.value) return {title: title.value};
  return {
    href: href.value,
    target: '_blank',
    rel: 'noopener noreferrer',
    title: title.value,
  };
});

const callerAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    role: _role,
    href: _href,
    'aria-label': _ariaLabel,
    title: _title,
    ...rest
  } = attrs as Record<string, unknown> & {class?: unknown; style?: unknown};
  return rest;
});
const callerClass = computed(() => (attrs.class as string | undefined) ?? undefined);

const themedData = computed(() => themeProps('citation', {variant: props.variant}));

const rootAttrs = computed(() => {
  const out: Record<string, unknown> = {};
  Object.assign(out, callerAttrs.value);
  Object.assign(out, linkAttrs.value);
  const {class: _themedClass, ...themedAttrs} = themedData.value;
  Object.assign(out, themedAttrs);
  const style = rootStyle.value;
  if (style != null) out['style'] = style;
  return out;
});

function rootClass() {
  return cx(
    themedData.value.class,
    href.value != null && 'astryx-citation--interactive',
    hasIcon() && 'astryx-citation--with-icon',
    props.className,
    callerClass.value,
  );
}

const rootStyle = computed(() => toStyle(props.xstyle, attrs.style as XStyle));

</script>

<style>
@layer astryx-base {
  /* ---- label ---- */
  .astryx-citation[data-variant='label'] {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-1);
    vertical-align: middle;
    height: max(var(--spacing-5), 1lh);
    font-size: var(--text-supporting-size);
    font-weight: var(--text-supporting-weight);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    border-radius: var(--radius-element);
    border-width: var(--border-width);
    border-style: solid;
    border-color: var(--color-border);
    padding-inline: var(--spacing-2);
    margin-inline-start: var(--spacing-0-5);
    text-decoration: none;
    transition-property: background-color, border-color, color;
    transition-duration: var(--duration-fast-max);
    transition-timing-function: var(--ease-standard);
    max-width: 15em;
    overflow: hidden;
  }

  /* 官方 styles.labelWithIcon 在 styles.label 之后应用（同属性后者胜出）。
     Vue 侧 label 基座是 `.astryx-citation[data-variant='label']`(0,2,0)，
     单类规则(0,1,0)会被反压 → 复合选择器显式表达覆盖方向。 */
  .astryx-citation[data-variant='label'].astryx-citation--with-icon {
    padding-inline-start: var(--spacing-0-5);
  }

  .astryx-citation__label-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  .astryx-citation--interactive {
    cursor: pointer;
  }

  .astryx-citation--interactive:where(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  @media (hover: hover) {
    .astryx-citation[data-variant='label']:where(.astryx-citation--interactive):hover:where(
        :not(:disabled, [aria-disabled='true'])
      ) {
      background-color: var(--color-overlay-hover);
      color: var(--color-text-primary);
    }
  }

  .astryx-citation[data-variant='label'] {
    color: var(--color-text-secondary);
  }

  /* ---- number ---- */
  .astryx-citation[data-variant='number'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    vertical-align: super;
    font-size: var(--text-supporting-size);
    font-weight: var(--font-weight-semibold);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
    background-color: var(--color-accent-muted);
    border-radius: var(--radius-full);
    min-width: var(--spacing-5);
    height: max(var(--spacing-5), min(1lh, 1.5em));
    padding-inline: var(--spacing-1);
    text-decoration: none;
    transition-property: background-color;
    transition-duration: var(--duration-fast-max);
    transition-timing-function: var(--ease-standard);
  }

  .astryx-citation[data-variant='number'].astryx-citation--interactive {
    cursor: pointer;
  }

  .astryx-citation[data-variant='number'].astryx-citation--interactive:where(
      :disabled,
      [aria-disabled='true']
    ) {
    cursor: default;
  }

  @media (hover: hover) {
    .astryx-citation[data-variant='number'].astryx-citation--interactive:hover:where(
        :not(:disabled, [aria-disabled='true'])
      ) {
      background-color: var(--color-overlay-hover);
    }
  }

  /* ---- icon ---- */
  .astryx-citation__icon-wrap {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--spacing-4);
    height: var(--spacing-4);
    border-radius: var(--radius-full);
    background-color: var(--color-background-surface);
    border-width: var(--border-width);
    border-style: solid;
    border-color: var(--color-border);
    overflow: hidden;
    flex-shrink: 0;
  }

  .astryx-citation__icon {
    width: var(--spacing-3);
    height: var(--spacing-3);
  }
}
</style>
