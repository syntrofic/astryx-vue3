<template>
  <ResolveLabel v-slot="{content}">
    <div ref="rootEl" v-bind="rootProps(content !== undefined)">
      <div :class="lineClass" />
      <template v-if="content !== undefined">
        <div :id="labelId" :class="labelClass"><RenderLabel :value="content" /></div>
        <div :class="lineClass" />
      </template>
    </div>
  </ResolveLabel>
</template>

<script setup lang="ts">
import {Comment, Fragment, Text, computed, defineComponent, normalizeStyle, useAttrs, useId, useSlots, useTemplateRef} from 'vue';
import type {CSSProperties, VNode, VNodeChild} from 'vue';
import {cx, isRenderable, themeProps, toStyle} from '../../utils';
import type {ClassInput} from '../../utils';
import type {DividerProps} from './Divider.types';

/**
 * Divider — 内容分区的视觉分隔线（可带居中标签）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Divider/Divider.tsx`。
 * DOM 契约（与官方逐字符一致）：
 * - 根：`role="separator"` + `aria-orientation` + `class="astryx-divider"` +
 *   `data-variant` + `data-orientation`（后两者总是输出，默认 `subtle` / `horizontal`）
 * - 线：1 条（无标签）或 2 条（有标签）内部 `div`
 * - 标签：`<div id={useId()}>{label}</div>`，并通过 `aria-labelledby` 关联到
 *   separator（除非调用方显式给 `aria-label`/`aria-labelledby`）——WCAG 1.3.1，
 *   分隔符的可访问名不来自内容，必须显式引用。
 *
 * `label`：官方是 `ReactNode`。Vue 支持 `label` prop 与 `#label` 插槽（插槽优先）；「可渲染」判定照抄官方 `isRenderable`：`null`、
 * `undefined`、布尔值、空字符串不渲染，数字 `0` 渲染。
 */
defineOptions({name: 'Divider', inheritAttrs: false});

const props = withDefaults(defineProps<DividerProps>(), {
  orientation: 'horizontal',
  variant: 'subtle',
  isFullBleed: false,
});

const attrs = useAttrs();
const slots = useSlots();
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');

/** React `useId` 的 Vue 等价物（3.5+），用于 label ↔ aria-labelledby 关联。 */
const labelId = useId();

const isHorizontal = computed(() => props.orientation === 'horizontal');

/** 插槽内容是否可渲染（忽略注释节点与空文本节点；Fragment 递归判定）。 */
function hasRenderableNodes(nodes: VNode[] | undefined): boolean {
  if (!nodes || nodes.length === 0) return false;
  return nodes.some((node) => {
    if (node == null || typeof node !== 'object') return false;
    if (node.type === Comment) return false;
    if (node.type === Text) return typeof node.children === 'string' && node.children !== '';
    if (node.type === Fragment) return hasRenderableNodes(node.children as VNode[]);
    return true;
  });
}

const ResolveLabel = defineComponent({
  setup: (_, {slots: renderSlots}) => () => {
    const nodes = slots.label?.();
    const content = hasRenderableNodes(nodes) ? nodes : isRenderable(props.label) ? props.label : undefined;
    return renderSlots.default?.({content})[0];
  },
});

const RenderLabel = defineComponent({
  props: ['value'],
  setup: props => () => props.value as VNodeChild,
});

/** `themeProps('divider', {variant, orientation})`。 */
const theme = computed(() =>
  themeProps('divider', {variant: props.variant, orientation: props.orientation}),
);

/** 线的内部类：方向（尺寸声明不同）+ 变体（颜色声明不同）。 */
const lineClass = computed(() =>
  [
    'astryx-divider__line',
    isHorizontal.value ? 'astryx-divider__line--horizontal' : 'astryx-divider__line--vertical',
    `astryx-divider__line--${props.variant}`,
  ].join(' '),
);

/** 标签内部类：垂直方向改用 block padding（官方 `labelStyles.verticalLabel`）。 */
const labelClass = computed(() =>
  isHorizontal.value
    ? 'astryx-divider__label'
    : 'astryx-divider__label astryx-divider__label--vertical',
);

function rootProps(hasLabel: boolean) {
  const {class: callerClass, style: callerStyle, 'aria-label': ariaLabel,
    'aria-labelledby': labelledBy, ...rest} = attrs;
  const {class: themeClass, ...themeData} = theme.value;
  const style = toStyle(props.xstyle,
    callerStyle == null ? undefined : normalizeStyle([callerStyle]) as CSSProperties);
  const ariaLabelAttr = ariaLabel as string | undefined;
  const labelledByAttr = labelledBy as string | undefined;
  return {
    ...rest,
    ...themeData,
    role: 'separator',
    'aria-orientation': props.orientation,
    'aria-label': ariaLabelAttr,
    'aria-labelledby': labelledByAttr ?? (hasLabel && ariaLabelAttr == null ? labelId : undefined),
    class: cx(themeClass, props.isFullBleed &&
      (isHorizontal.value ? 'astryx-divider__full-bleed-horizontal' : 'astryx-divider__full-bleed-vertical'),
      props.className, callerClass as ClassInput),
    ...(style ? {style} : {}),
  };
}

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* Divider.tsx:
     baseStyles.horizontal / .vertical
     lineStyles.horizontalLine / verticalLine / subtle / strong
     labelStyles.label / verticalLabel
     fullBleedStyles.horizontal / vertical */

  .astryx-divider[data-orientation='horizontal'] {
    display: flex;
    align-items: center;
    width: 100%;
  }
  .astryx-divider[data-orientation='vertical'] {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    height: 100%;
  }

  /* lineStyles.horizontalLine / verticalLine */
  .astryx-divider__line--horizontal {
    height: var(--border-width);
    flex-grow: 1;
    flex-shrink: 1;
  }
  .astryx-divider__line--vertical {
    width: var(--border-width);
    flex-grow: 1;
    flex-shrink: 1;
  }

  /* lineStyles.subtle / strong */
  .astryx-divider__line--subtle {
    background-color: var(--color-border);
  }
  .astryx-divider__line--strong {
    background-color: var(--color-border-emphasized);
  }

  /* labelStyles.label（小号次要文本） */
  .astryx-divider__label {
    flex-shrink: 0;
    padding-inline: var(--spacing-3);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }

  /* labelStyles.verticalLabel（官方硬编码 paddingInline: 0） */
  .astryx-divider__label--vertical {
    padding-inline: 0;
    padding-block: var(--spacing-3);
  }

  /* fullBleedStyles.horizontal：负边距 + 宽度补偿容器 padding */
  .astryx-divider__full-bleed-horizontal {
    margin-inline-start: calc(-1 * var(--container-padding-inline-start, 0px));
    margin-inline-end: calc(-1 * var(--container-padding-inline-end, 0px));
    width: calc(100% + var(--container-padding-inline-start, 0px) + var(--container-padding-inline-end, 0px));
  }

  /* fullBleedStyles.vertical：负边距 + 高度补偿容器 padding */
  .astryx-divider__full-bleed-vertical {
    margin-block-start: calc(-1 * var(--container-padding-block-start, 0px));
    margin-block-end: calc(-1 * var(--container-padding-block-end, 0px));
    height: calc(100% + var(--container-padding-block-start, 0px) + var(--container-padding-block-end, 0px));
  }
}
</style>
