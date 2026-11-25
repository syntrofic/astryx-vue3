<template>
  <div ref="rootEl" v-bind="theme" :class="rootClasses" :style="toStyle(props.xstyle)">
    <div :class="innerClasses" :style="innerStyle">
      <LayoutAreaProvider v-if="hasHeader" area="header">
        <slot name="header"><RenderNode v-if="props.header !== undefined" :node="props.header" /></slot>
      </LayoutAreaProvider>
      <div :class="middleClasses" :style="middleStyle">
        <LayoutAreaProvider v-if="hasStart" area="start">
          <slot name="start"><RenderNode v-if="props.start !== undefined" :node="props.start" /></slot>
        </LayoutAreaProvider>
        <div :class="contentItemClasses">
          <LayoutAreaProvider area="content">
            <slot name="content">
              <slot><RenderNode v-if="props.content !== undefined" :node="props.content" /></slot>
            </slot>
          </LayoutAreaProvider>
        </div>
        <LayoutAreaProvider v-if="hasEnd" area="end">
          <slot name="end"><RenderNode v-if="props.end !== undefined" :node="props.end" /></slot>
        </LayoutAreaProvider>
      </div>
      <LayoutAreaProvider v-if="hasFooter" area="footer">
        <slot name="footer"><RenderNode v-if="props.footer !== undefined" :node="props.footer" /></slot>
      </LayoutAreaProvider>
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed, provide, useSlots, useTemplateRef} from 'vue';
import {themeProps, toStyle} from '../../utils';
import type {LayoutProps, SizeValue} from './Layout.types';
import {
  LayoutAreaProvider,
  LayoutDividerContext,
  LayoutSlotsContext,
  RenderNode,
  useLayoutDivider,
  type LayoutSlots,
} from './contexts';
import {classes, layoutStyleKey, spacingKey} from './layoutStyles';

/**
 * Layout — 五槽位通用布局原语（header / start / content / end / footer）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Layout/Layout.tsx`（468 行）。
 * 官方还从本目录导出 `container()` / `overlayPaddingReset` / `edgeCompSlot` /
 * LayoutHeader / LayoutFooter / LayoutContent / LayoutPanel 等；组件见同目录文件。
 *
 * DOM 契约（与官方逐字符一致）：
 * ```html
 * <div class="astryx-layout" data-height="fill">
 *   <div class="<内部 stack/padding 类>">   <!-- layoutInner -->
 *     <header 槽内容 />
 *     <div class="<内部 stack 类>">        <!-- middle -->
 *       <start 槽内容 />
 *       <div class="<内部 stackItem 类>"><content 槽内容 /></div>
 *       <end 槽内容 />
 *     </div>
 *     <footer 槽内容 />
 *   </div>
 * </div>
 * ```
 * - 官方 StyleX 原子类 → 每个 style key 一个内部类 `astryx-layout__<kebab-key>`
 *   （声明逐条照抄；parity 归一化忽略内部类）。
 * - `data-height` 始终输出（默认 `fill`）。
 * - `contentWidth` 的官方编译形态是**类 + 内联 CSS 变量**（已在 parity:dom 验证）：
 *   inner 上是 `--layout-content-width` / `--layout-alignment-width`，middle 上是
 *   `--astryx-layout-content-width-inline`（对应官方 `--x-maxWidth`）。
 * - 插槽：header/start/end/footer/content 用同名命名插槽；`content`/字符串 props
 *   作为 parity fixtures 的回退；默认插槽 = `children`（`content` 优先）。
 */
defineOptions({name: 'Layout', inheritAttrs: true});

const props = withDefaults(defineProps<LayoutProps>(), {
  height: 'fill',
});

const slots = useSlots();
const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});

const theme = computed(() => themeProps('layout', {height: props.height}));

/** 官方 `isRenderable`：null/undefined/boolean/'' 视为空。 */
function isRenderable(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}

const hasHeader = computed(() => isRenderable(props.header) || slots.header != null);
const hasFooter = computed(() => isRenderable(props.footer) || slots.footer != null);
const hasStart = computed(() => isRenderable(props.start) || slots.start != null);
const hasEnd = computed(() => isRenderable(props.end) || slots.end != null);

const isFill = computed(() => props.height === 'fill');

// ----- 官方 useMemo(dividerCtxValue)：只有显式 defaultHasDividers 才提供 -----
// 官方在值变回 null 时会卸载 Provider，子组件回到祖先 context；Vue 无法动态
// 取消 provide，因此回退到注入到的祖先值（语义等价）。
const ancestorDivider = useLayoutDivider();
provide(
  LayoutSlotsContext,
  computed<LayoutSlots>(() => ({
    hasHeader: hasHeader.value,
    hasFooter: hasFooter.value,
    hasStart: hasStart.value,
    hasEnd: hasEnd.value,
  })),
);
provide(
  LayoutDividerContext,
  computed(() =>
    props.defaultHasDividers != null
      ? {defaultHasDividers: props.defaultHasDividers}
      : ancestorDivider.value,
  ),
);
// Layout 不提供 LayoutContainerContext（官方同样不提供，由 Card/Dialog 等容器提供）。

// ----- contentWidth 解析（官方 supportsInternalContentWidthAlignment） -----
function supportsInternalContentWidthAlignment(width: SizeValue | undefined): boolean {
  if (width == null || typeof width === 'number') return true;
  const value = width.trim().toLowerCase();
  if (value.includes('%')) return false;
  return (
    value === '0' ||
    /^-?(?:\d+(?:\.\d+)?|\.\d+)[a-z]+$/.test(value) ||
    /^(?:calc|min|max|clamp)\(/.test(value)
  );
}

const usesInternalContentWidth = computed(
  () => props.contentWidth != null && supportsInternalContentWidthAlignment(props.contentWidth),
);
const hasBothPanels = computed(() => hasStart.value && hasEnd.value);
const hasSinglePanel = computed(() => hasStart.value !== hasEnd.value);

function sizeValue(width: SizeValue): string {
  return typeof width === 'number' ? `${width}px` : width;
}

/** 官方 dynamicStyles.contentWidthVar / contentAlignmentWidthVar → 内联 CSS 变量。 */
const innerStyle = computed(() => {
  if (props.contentWidth == null) return undefined;
  const style: Record<string, string> = {
    '--layout-content-width': sizeValue(props.contentWidth),
  };
  if (usesInternalContentWidth.value) {
    style['--layout-alignment-width'] = sizeValue(props.contentWidth);
  }
  return style;
});

const usesContentWidthClass = computed(
  () =>
    props.contentWidth != null &&
    (!usesInternalContentWidth.value || hasBothPanels.value),
);

/** 官方 dynamicStyles.contentWidth → middle 上的内联 `--x-maxWidth` + 类规则。 */
const middleStyle = computed(() =>
  usesContentWidthClass.value && props.contentWidth != null
    ? {'--astryx-layout-content-width-inline': sizeValue(props.contentWidth)}
    : undefined,
);

const rootClasses = computed(() =>
  classes(
    layoutStyleKey('layoutOuter'),
    isFill.value ? layoutStyleKey('fill') : layoutStyleKey('auto'),
    props.className,
  ),
);

const innerClasses = computed(() =>
  classes(
    layoutStyleKey('layoutInner'),
    // 官方 stylex.defaultMarker() 的标记类（parity 归一化不认识 `x-...` 形式，
    // 因此必须逐字符保留；它不承载任何样式）。
    'x-default-marker',
    'astryx-layout__stack',
    'astryx-layout__stack-vertical',
    isFill.value ? layoutStyleKey('fill') : layoutStyleKey('auto'),
    props.padding === 0 && layoutStyleKey('Layout.styles.fullBleed'),
    props.padding != null &&
      layoutStyleKey(`layoutPaddingOuterXVarStyles.${spacingKey(props.padding)}`),
    props.padding != null &&
      layoutStyleKey(`layoutPaddingOuterYVarStyles.${spacingKey(props.padding)}`),
  ),
);

const middleClasses = computed(() =>
  classes(
    'astryx-layout__stack',
    'astryx-layout__stack-horizontal',
    layoutStyleKey('middle'),
    usesContentWidthClass.value && layoutStyleKey('contentWidth'),
    usesInternalContentWidth.value && !hasBothPanels.value && layoutStyleKey('middleQuery'),
    usesInternalContentWidth.value && hasSinglePanel.value && layoutStyleKey('singlePanelMiddle'),
    usesInternalContentWidth.value &&
      hasStart.value &&
      !hasEnd.value &&
      layoutStyleKey('singleStartPanel'),
    usesInternalContentWidth.value &&
      !hasStart.value &&
      hasEnd.value &&
      layoutStyleKey('singleEndPanel'),
  ),
);

const contentItemClasses = computed(() =>
  classes(
    'astryx-layout__stack-item',
    'astryx-layout__stack-item-fill',
    usesInternalContentWidth.value &&
      !hasStart.value &&
      !hasEnd.value &&
      layoutStyleKey('singleColumnContent'),
  ),
);
</script>

<style>
@layer astryx-base {
  /* ===== src/Layout/Layout.tsx ===== */
  .astryx-layout__layout-outer {
    margin-inline-start: calc(-1 * var(--container-padding-inline-start, 0px));
    margin-inline-end: calc(-1 * var(--container-padding-inline-end, 0px));
    margin-block-start: calc(-1 * var(--container-padding-block-start, 0px));
    margin-block-end: calc(-1 * var(--container-padding-block-end, 0px));
  }
  .astryx-layout__layout-inner {
    --container-padding-inline-start: 0px;
    --container-padding-inline-end: 0px;
    --container-padding-block-start: 0px;
    --container-padding-block-end: 0px;
    --layout-content-width: initial;
    --layout-alignment-width: 100cqi;
    --layout-padding-own-outer-x: initial;
    --layout-padding-own-outer-y: initial;
    --_layout-flush-block-start: initial;
    --_layout-flush-block-end: initial;
  }
  .astryx-layout__fill {
    height: calc(100% + var(--container-padding-block-start, 0px) + var(--container-padding-block-end, 0px));
    max-height: var(--container-max-height, none);
  }
  .astryx-layout__auto {
    min-height: 100%;
  }
  .astryx-layout__middle {
    flex: 1;
    min-height: 0;
  }
  /* 官方 stylex.when.siblingBefore/siblingAfter：无 data-divider 的 header/footer
     相邻时，middle 折叠相邻内边距（等价 :has 表达，选择器语义一致）。 */
  .astryx-layout__layout-inner:has(> .astryx-layout__header-marker:not([data-divider]) + .astryx-layout__middle) > .astryx-layout__middle {
    --_layout-flush-block-start: 0px;
  }
  .astryx-layout__layout-inner:has(> .astryx-layout__middle + .astryx-layout__footer-marker:not([data-divider])) > .astryx-layout__middle {
    --_layout-flush-block-end: 0px;
  }
  .astryx-layout__middle:has(> div > .astryx-layout-content) {
    container-type: inline-size;
  }
  .astryx-layout__single-column-content {
    width: 100%;
    max-width: var(--layout-content-width, none);
    margin-inline: auto;
  }
  .astryx-layout__single-column-content:has(> .astryx-layout-content) {
    max-width: none;
  }
  .astryx-layout__single-panel-middle {
    box-sizing: border-box;
    width: 100%;
    max-width: var(--layout-content-width, none);
    margin-inline: auto;
  }
  .astryx-layout__single-panel-middle:has(> div > .astryx-layout-content) {
    max-width: none;
    margin-inline: 0;
  }
  .astryx-layout__single-start-panel:has(> div > .astryx-layout-content) {
    padding-inline-start: max(0px, calc((100% - var(--layout-content-width)) / 2));
  }
  .astryx-layout__single-end-panel:has(> div > .astryx-layout-content) {
    padding-inline-end: max(0px, calc((100% - var(--layout-content-width)) / 2));
  }
  .astryx-layout__layout-styles-full-bleed {
    --layout-padding-own-outer-x: 0px;
    --layout-padding-own-outer-y: 0px;
  }
  /* 官方 dynamicStyles.contentWidth（类规则；值走内联 --x-maxWidth） */
  .astryx-layout__content-width {
    width: 100%;
    max-width: var(--astryx-layout-content-width-inline);
    margin-inline: auto;
  }

  /* ===== src/Layout/LayoutContent.tsx ===== */
  .astryx-layout__content {
    box-sizing: border-box;
    height: 100%;
    flex: 1;
    min-height: 0;
    overflow: clip;
    padding-inline-start: var(--layout-padding-inner-x, var(--spacing-4));
    padding-inline-end: var(--layout-padding-inner-x, var(--spacing-4));
    padding-block-start: var(--_layout-flush-block-start, var(--layout-padding-inner-y, var(--spacing-4)));
    padding-block-end: var(--_layout-flush-block-end, var(--layout-padding-inner-y, var(--spacing-4)));
    --container-padding-inline-start: var(--layout-padding-inner-x, var(--spacing-4));
    --container-padding-inline-end: var(--layout-padding-inner-x, var(--spacing-4));
    --container-padding-block-start: var(--_layout-flush-block-start, var(--layout-padding-inner-y, var(--spacing-4)));
    --container-padding-block-end: var(--_layout-flush-block-end, var(--layout-padding-inner-y, var(--spacing-4)));
  }
  .astryx-layout__no-start {
    padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
  }
  .astryx-layout__no-end {
    padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
  }
  .astryx-layout__layout-content-styles-no-header {
    padding-block-start: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
    --container-padding-block-start: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
  }
  .astryx-layout__layout-content-styles-no-footer {
    padding-block-end: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
    --container-padding-block-end: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
  }
  .astryx-layout__layout-content-styles-scrollable {
    overflow: auto;
  }
  /* 官方 LayoutContent 的 constrained* 是**本地** stylex.create，注册在
     import 进来的 paddingStyles（padding.stylex.ts）之后，所以同属单类原子时
     由样式表顺序胜出、覆盖 padding 的 paddingInlineStart/End。
     我们的样式把 paddingStyles 写在后面（见下方 `padding-styles-*`），若保持
     单类特异性会被 padding 覆盖 —— 与官方相反。按 docs/02 §15「用复合选择器
     表达覆盖方向」，限定在根稳定类 `.astryx-layout-content` 上（0,2,0），
     显式声明「LayoutContent 的 constrained 覆盖共享 paddingStyles」，
     不依赖样式表拼接顺序。
     关键点：`--layout-alignment-width` 未设置时（LayoutContent 脱离 Layout 使用）
     该 calc 无效 → IACVT → padding 回到初始值 0，官方同样如此（padding-2
     fixture 的左右 padding 为 0 即此因）。 */
  .astryx-layout-content.astryx-layout__constrained-no-panels-start {
    padding-inline-start: max(var(--container-padding-inline-start, 0px), calc((100cqi - var(--layout-alignment-width)) / 2 + var(--container-padding-inline-start, 0px)));
  }
  .astryx-layout-content.astryx-layout__constrained-no-panels-end {
    padding-inline-end: max(var(--container-padding-inline-end, 0px), calc((100cqi - var(--layout-alignment-width)) / 2 + var(--container-padding-inline-end, 0px)));
  }
  .astryx-layout-content.astryx-layout__constrained-single-start-panel {
    padding-inline-end: max(var(--container-padding-inline-end, 0px), calc(100cqi - var(--layout-alignment-width) + var(--container-padding-inline-end, 0px)));
  }
  .astryx-layout-content.astryx-layout__constrained-single-end-panel {
    padding-inline-start: max(var(--container-padding-inline-start, 0px), calc(100cqi - var(--layout-alignment-width) + var(--container-padding-inline-start, 0px)));
  }
  .astryx-layout__layout-content-styles-full-bleed {
    padding-inline-start: 0;
    padding-inline-end: 0;
    padding-block-start: 0;
    padding-block-end: 0;
    --container-padding-inline-start: 0px;
    --container-padding-inline-end: 0px;
    --container-padding-block-start: 0px;
    --container-padding-block-end: 0px;
  }

  /* ===== src/Layout/LayoutFooter.tsx ===== */
  .astryx-layout__footer {
    flex-shrink: 0;
  }
  .astryx-layout__layout-footer-styles-inner {
    box-sizing: border-box;
    max-width: var(--layout-content-width, none);
    margin-inline: auto;
    padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    padding-block-start: var(--layout-padding-inner-y, var(--spacing-4));
    padding-block-end: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
    --container-padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-block-start: var(--layout-padding-inner-y, var(--spacing-4));
    --container-padding-block-end: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
  }
  .astryx-layout__layout-footer-styles-full-bleed {
    padding-inline-start: 0;
    padding-inline-end: 0;
    padding-block-start: 0;
    padding-block-end: 0;
    --container-padding-inline-start: 0px;
    --container-padding-inline-end: 0px;
    --container-padding-block-start: 0px;
    --container-padding-block-end: 0px;
  }
  .astryx-layout__layout-footer-styles-divider {
    border-block-start-width: 1px;
    border-block-start-style: solid;
    border-block-start-color: var(--color-border);
  }
  .astryx-layout__layout-footer-dynamic-styles-sizing {
    height: var(--astryx-layout-footer-height);
  }

  /* ===== src/Layout/LayoutHeader.tsx ===== */
  .astryx-layout__header {
    flex-shrink: 0;
  }
  .astryx-layout__layout-header-styles-inner {
    box-sizing: border-box;
    max-width: var(--layout-content-width, none);
    margin-inline: auto;
    padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    padding-block-start: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
    padding-block-end: var(--layout-padding-inner-y, var(--spacing-4));
    --container-padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-block-start: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
    --container-padding-block-end: var(--layout-padding-inner-y, var(--spacing-4));
  }
  .astryx-layout__layout-header-styles-full-bleed {
    padding-inline-start: 0;
    padding-inline-end: 0;
    padding-block-start: 0;
    padding-block-end: 0;
    --container-padding-inline-start: 0px;
    --container-padding-inline-end: 0px;
    --container-padding-block-start: 0px;
    --container-padding-block-end: 0px;
  }
  .astryx-layout__layout-header-styles-divider {
    border-block-end-width: 1px;
    border-block-end-style: solid;
    border-block-end-color: var(--color-border);
  }
  .astryx-layout__layout-header-dynamic-styles-sizing {
    height: var(--astryx-layout-header-height);
  }

  /* ===== src/Layout/LayoutPanel.tsx ===== */
  .astryx-layout__panel {
    box-sizing: border-box;
    flex-shrink: 0;
    overflow: clip;
    padding-inline-start: var(--layout-padding-inner-x, var(--spacing-4));
    padding-inline-end: var(--layout-padding-inner-x, var(--spacing-4));
    padding-block-start: var(--layout-padding-inner-y, var(--spacing-4));
    padding-block-end: var(--layout-padding-inner-y, var(--spacing-4));
    --container-padding-inline-start: var(--layout-padding-inner-x, var(--spacing-4));
    --container-padding-inline-end: var(--layout-padding-inner-x, var(--spacing-4));
    --container-padding-block-start: var(--layout-padding-inner-y, var(--spacing-4));
    --container-padding-block-end: var(--layout-padding-inner-y, var(--spacing-4));
  }
  .astryx-layout__start-panel {
    padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-inline-start: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
  }
  .astryx-layout__end-panel {
    padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
    --container-padding-inline-end: var(--layout-padding-own-outer-x, var(--layout-padding-outer-x, var(--spacing-4)));
  }
  .astryx-layout__layout-panel-styles-no-header {
    padding-block-start: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
    --container-padding-block-start: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
  }
  .astryx-layout__layout-panel-styles-no-footer {
    padding-block-end: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
    --container-padding-block-end: var(--layout-padding-own-outer-y, var(--layout-padding-outer-y, var(--spacing-4)));
  }
  .astryx-layout__layout-panel-styles-full-bleed {
    padding-inline-start: 0;
    padding-inline-end: 0;
    padding-block-start: 0;
    padding-block-end: 0;
    --container-padding-inline-start: 0px;
    --container-padding-inline-end: 0px;
    --container-padding-block-start: 0px;
    --container-padding-block-end: 0px;
  }
  .astryx-layout__layout-panel-styles-scrollable {
    overflow: auto;
  }
  .astryx-layout__zero-width {
    padding-inline-start: 0;
    padding-inline-end: 0;
    overflow: clip;
  }
  .astryx-layout__divider-end {
    border-inline-end-width: 1px;
    border-inline-end-style: solid;
    border-inline-end-color: var(--color-border);
  }
  .astryx-layout__divider-start {
    border-inline-start-width: 1px;
    border-inline-start-style: solid;
    border-inline-start-color: var(--color-border);
  }
  .astryx-layout__collapse-start {
    margin-inline-start: calc(-1 * var(--layout-padding-inner-x, var(--spacing-4)));
  }
  .astryx-layout__collapse-end {
    margin-inline-end: calc(-1 * var(--layout-padding-inner-x, var(--spacing-4)));
  }
  .astryx-layout__layout-panel-dynamic-styles-sizing {
    width: var(--astryx-layout-panel-width);
  }

  /* ===== src/Layout/overlayPaddingReset.stylex.ts :: reset ===== */
  .astryx-layout__reset {
    --container-padding-inline-start: 0px;
    --container-padding-inline-end: 0px;
    --container-padding-block-start: 0px;
    --container-padding-block-end: 0px;
    --container-corner-start-start: 0px;
    --container-corner-start-end: 0px;
    --container-corner-end-start: 0px;
    --container-corner-end-end: 0px;
    --_container-bleed-block-start: 0px;
    --_container-bleed-block-end: 0px;
    --layout-padding-outer-x: initial;
    --layout-padding-outer-y: initial;
    --layout-padding-own-outer-x: initial;
    --layout-padding-own-outer-y: initial;
    --layout-padding-inner-x: initial;
    --layout-padding-inner-y: initial;
    --_section-padding-propagated: initial;
  }

  /* ===== src/Layout/layoutReset.ts :: root（Layout 根 / AppShell 根的重置） ===== */
  .astryx-layout__root {
    --layout-content-width: initial;
    --layout-alignment-width: initial;
    --_layout-flush-block-start: initial;
    --_layout-flush-block-end: initial;
    --container-max-height: initial;
  }

  /* ===== src/Layout/container.stylex.ts :: container（容器 padding 变量消费者） ===== */
  .astryx-layout__container {
    box-sizing: border-box;
    padding-inline-start: var(--container-padding-inline-start);
    padding-inline-end: var(--container-padding-inline-end);
    padding-block-start: var(--container-padding-block-start);
    padding-block-end: var(--container-padding-block-end);
    --layout-padding-own-outer-x: initial;
    --layout-padding-own-outer-y: initial;
  }

  /* 官方 containerMaxHeight(maxHeight) 动态样式：内联变量 + 类规则 */
  .astryx-layout__container-max-height {
    --container-max-height: var(--astryx-layout-container-max-height, none);
  }

  /* ===== src/Layout/edgeCompensation.stylex.ts :: edgeCompSlot(amount) ===== */
  .astryx-layout__inset {
    margin-inline-start: calc(-1 * var(--astryx-layout-edge-comp-amount, 0px));
    margin-inline-end: calc(-1 * var(--astryx-layout-edge-comp-amount, 0px));
  }

  /* ===== 共享模块：src/Layout/container.stylex.ts 等（机械翻译，见 README §3）
     这些 style key 属于官方 Layout 目录（container()/corners/bleed/reset/padding），
     供 Card/Section/Dialog 等容器组件读取；Layout 家族自身只使用 padding 部分。 ===== */
  /* src/Layout/container.stylex.ts :: cardDefaultPaddingStyles.containerPaddingInlineStart */
  .astryx-layout__card-default-padding-styles-container-padding-inline-start {
    --container-padding-inline-start: var(--astryx-card-padding-inline-start, var(--astryx-card-padding-inline, var(--astryx-card-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: cardDefaultPaddingStyles.containerPaddingInlineEnd */
  .astryx-layout__card-default-padding-styles-container-padding-inline-end {
    --container-padding-inline-end: var(--astryx-card-padding-inline-end, var(--astryx-card-padding-inline, var(--astryx-card-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: cardDefaultPaddingStyles.containerPaddingBlockStart */
  .astryx-layout__card-default-padding-styles-container-padding-block-start {
    --container-padding-block-start: var(--astryx-card-padding-block-start, var(--astryx-card-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: cardDefaultPaddingStyles.containerPaddingBlockEnd */
  .astryx-layout__card-default-padding-styles-container-padding-block-end {
    --container-padding-block-end: var(--astryx-card-padding-block-end, var(--astryx-card-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: cardDefaultPaddingStyles.layoutPaddingOuterX */
  .astryx-layout__card-default-padding-styles-layout-padding-outer-x {
    --layout-padding-outer-x: var(--astryx-card-padding-inline-start, var(--astryx-card-padding-inline, var(--astryx-card-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: cardDefaultPaddingStyles.layoutPaddingOuterY */
  .astryx-layout__card-default-padding-styles-layout-padding-outer-y {
    --layout-padding-outer-y: var(--astryx-card-padding-block-start, var(--astryx-card-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: cardDefaultPaddingStyles.layoutPaddingInnerX */
  .astryx-layout__card-default-padding-styles-layout-padding-inner-x {
    --layout-padding-inner-x: var(--astryx-card-padding-inline-start, var(--astryx-card-padding-inline, var(--astryx-card-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: cardDefaultPaddingStyles.layoutPaddingInnerY */
  .astryx-layout__card-default-padding-styles-layout-padding-inner-y {
    --layout-padding-inner-y: var(--astryx-card-padding-block-start, var(--astryx-card-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: sectionDefaultPaddingStyles.containerPaddingInlineStart */
  .astryx-layout__section-default-padding-styles-container-padding-inline-start {
    --container-padding-inline-start: var(--astryx-section-padding-inline-start, var(--astryx-section-padding-inline, var(--_section-padding-propagated, var(--astryx-section-padding, var(--spacing-4)))));
  }

  /* src/Layout/container.stylex.ts :: sectionDefaultPaddingStyles.containerPaddingInlineEnd */
  .astryx-layout__section-default-padding-styles-container-padding-inline-end {
    --container-padding-inline-end: var(--astryx-section-padding-inline-end, var(--astryx-section-padding-inline, var(--_section-padding-propagated, var(--astryx-section-padding, var(--spacing-4)))));
  }

  /* src/Layout/container.stylex.ts :: sectionDefaultPaddingStyles.containerPaddingBlockStart */
  .astryx-layout__section-default-padding-styles-container-padding-block-start {
    --container-padding-block-start: var(--astryx-section-padding-block-start, var(--_section-padding-propagated, var(--astryx-section-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: sectionDefaultPaddingStyles.containerPaddingBlockEnd */
  .astryx-layout__section-default-padding-styles-container-padding-block-end {
    --container-padding-block-end: var(--astryx-section-padding-block-end, var(--_section-padding-propagated, var(--astryx-section-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: sectionDefaultPaddingStyles.layoutPaddingOuterX */
  .astryx-layout__section-default-padding-styles-layout-padding-outer-x {
    --layout-padding-outer-x: var(--astryx-section-padding-inline-start, var(--astryx-section-padding-inline, var(--_section-padding-propagated, var(--astryx-section-padding, var(--spacing-4)))));
  }

  /* src/Layout/container.stylex.ts :: sectionDefaultPaddingStyles.layoutPaddingOuterY */
  .astryx-layout__section-default-padding-styles-layout-padding-outer-y {
    --layout-padding-outer-y: var(--astryx-section-padding-block-start, var(--_section-padding-propagated, var(--astryx-section-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: sectionDefaultPaddingStyles.layoutPaddingInnerX */
  .astryx-layout__section-default-padding-styles-layout-padding-inner-x {
    --layout-padding-inner-x: var(--astryx-section-padding-inline-start, var(--astryx-section-padding-inline, var(--_section-padding-propagated, var(--astryx-section-padding, var(--spacing-4)))));
  }

  /* src/Layout/container.stylex.ts :: sectionDefaultPaddingStyles.layoutPaddingInnerY */
  .astryx-layout__section-default-padding-styles-layout-padding-inner-y {
    --layout-padding-inner-y: var(--astryx-section-padding-block-start, var(--_section-padding-propagated, var(--astryx-section-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: dialogDefaultPaddingStyles.containerPaddingInlineStart */
  .astryx-layout__dialog-default-padding-styles-container-padding-inline-start {
    --container-padding-inline-start: var(--astryx-dialog-padding-inline-start, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: dialogDefaultPaddingStyles.containerPaddingInlineEnd */
  .astryx-layout__dialog-default-padding-styles-container-padding-inline-end {
    --container-padding-inline-end: var(--astryx-dialog-padding-inline-end, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: dialogDefaultPaddingStyles.containerPaddingBlockStart */
  .astryx-layout__dialog-default-padding-styles-container-padding-block-start {
    --container-padding-block-start: var(--astryx-dialog-padding-block-start, var(--astryx-dialog-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: dialogDefaultPaddingStyles.containerPaddingBlockEnd */
  .astryx-layout__dialog-default-padding-styles-container-padding-block-end {
    --container-padding-block-end: var(--astryx-dialog-padding-block-end, var(--astryx-dialog-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: dialogDefaultPaddingStyles.layoutPaddingOuterX */
  .astryx-layout__dialog-default-padding-styles-layout-padding-outer-x {
    --layout-padding-outer-x: var(--astryx-dialog-padding-inline-start, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: dialogDefaultPaddingStyles.layoutPaddingOuterY */
  .astryx-layout__dialog-default-padding-styles-layout-padding-outer-y {
    --layout-padding-outer-y: var(--astryx-dialog-padding-block-start, var(--astryx-dialog-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: dialogDefaultPaddingStyles.layoutPaddingInnerX */
  .astryx-layout__dialog-default-padding-styles-layout-padding-inner-x {
    --layout-padding-inner-x: var(--astryx-dialog-padding-inline-start, var(--astryx-dialog-padding-inline, var(--astryx-dialog-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: dialogDefaultPaddingStyles.layoutPaddingInnerY */
  .astryx-layout__dialog-default-padding-styles-layout-padding-inner-y {
    --layout-padding-inner-y: var(--astryx-dialog-padding-block-start, var(--astryx-dialog-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: bottomSheetDefaultPaddingStyles.containerPaddingInlineStart */
  .astryx-layout__bottom-sheet-default-padding-styles-container-padding-inline-start {
    --container-padding-inline-start: var(--astryx-bottom-sheet-padding-inline-start, var(--astryx-bottom-sheet-padding-inline, var(--astryx-bottom-sheet-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: bottomSheetDefaultPaddingStyles.containerPaddingInlineEnd */
  .astryx-layout__bottom-sheet-default-padding-styles-container-padding-inline-end {
    --container-padding-inline-end: var(--astryx-bottom-sheet-padding-inline-end, var(--astryx-bottom-sheet-padding-inline, var(--astryx-bottom-sheet-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: bottomSheetDefaultPaddingStyles.containerPaddingBlockStart */
  .astryx-layout__bottom-sheet-default-padding-styles-container-padding-block-start {
    --container-padding-block-start: max(calc(var(--astryx-bottom-sheet-padding-block-start, var(--astryx-bottom-sheet-padding, var(--spacing-4))) - var(--spacing-6)), 0px);
  }

  /* src/Layout/container.stylex.ts :: bottomSheetDefaultPaddingStyles.containerPaddingBlockEnd */
  .astryx-layout__bottom-sheet-default-padding-styles-container-padding-block-end {
    --container-padding-block-end: var(--astryx-bottom-sheet-padding-block-end, var(--astryx-bottom-sheet-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: bottomSheetDefaultPaddingStyles.layoutPaddingOuterX */
  .astryx-layout__bottom-sheet-default-padding-styles-layout-padding-outer-x {
    --layout-padding-outer-x: var(--astryx-bottom-sheet-padding-inline-start, var(--astryx-bottom-sheet-padding-inline, var(--astryx-bottom-sheet-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: bottomSheetDefaultPaddingStyles.layoutPaddingOuterY */
  .astryx-layout__bottom-sheet-default-padding-styles-layout-padding-outer-y {
    --layout-padding-outer-y: var(--astryx-bottom-sheet-padding-block-start, var(--astryx-bottom-sheet-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: bottomSheetDefaultPaddingStyles.layoutPaddingInnerX */
  .astryx-layout__bottom-sheet-default-padding-styles-layout-padding-inner-x {
    --layout-padding-inner-x: var(--astryx-bottom-sheet-padding-inline-start, var(--astryx-bottom-sheet-padding-inline, var(--astryx-bottom-sheet-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: bottomSheetDefaultPaddingStyles.layoutPaddingInnerY */
  .astryx-layout__bottom-sheet-default-padding-styles-layout-padding-inner-y {
    --layout-padding-inner-y: var(--astryx-bottom-sheet-padding-block-start, var(--astryx-bottom-sheet-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: drawerDefaultPaddingStyles.containerPaddingInlineStart */
  .astryx-layout__drawer-default-padding-styles-container-padding-inline-start {
    --container-padding-inline-start: var(--astryx-drawer-padding-inline-start, var(--astryx-drawer-padding-inline, var(--astryx-drawer-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: drawerDefaultPaddingStyles.containerPaddingInlineEnd */
  .astryx-layout__drawer-default-padding-styles-container-padding-inline-end {
    --container-padding-inline-end: var(--astryx-drawer-padding-inline-end, var(--astryx-drawer-padding-inline, var(--astryx-drawer-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: drawerDefaultPaddingStyles.containerPaddingBlockStart */
  .astryx-layout__drawer-default-padding-styles-container-padding-block-start {
    --container-padding-block-start: var(--astryx-drawer-padding-block-start, var(--astryx-drawer-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: drawerDefaultPaddingStyles.containerPaddingBlockEnd */
  .astryx-layout__drawer-default-padding-styles-container-padding-block-end {
    --container-padding-block-end: var(--astryx-drawer-padding-block-end, var(--astryx-drawer-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: drawerDefaultPaddingStyles.layoutPaddingOuterX */
  .astryx-layout__drawer-default-padding-styles-layout-padding-outer-x {
    --layout-padding-outer-x: var(--astryx-drawer-padding-inline-start, var(--astryx-drawer-padding-inline, var(--astryx-drawer-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: drawerDefaultPaddingStyles.layoutPaddingOuterY */
  .astryx-layout__drawer-default-padding-styles-layout-padding-outer-y {
    --layout-padding-outer-y: var(--astryx-drawer-padding-block-start, var(--astryx-drawer-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: drawerDefaultPaddingStyles.layoutPaddingInnerX */
  .astryx-layout__drawer-default-padding-styles-layout-padding-inner-x {
    --layout-padding-inner-x: var(--astryx-drawer-padding-inline-start, var(--astryx-drawer-padding-inline, var(--astryx-drawer-padding, var(--spacing-4))));
  }

  /* src/Layout/container.stylex.ts :: drawerDefaultPaddingStyles.layoutPaddingInnerY */
  .astryx-layout__drawer-default-padding-styles-layout-padding-inner-y {
    --layout-padding-inner-y: var(--astryx-drawer-padding-block-start, var(--astryx-drawer-padding, var(--spacing-4)));
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing0 */
  .astryx-layout__container-padding-inline-start-styles-spacing0 {
    --container-padding-inline-start: var(--spacing-0);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing0_5 */
  .astryx-layout__container-padding-inline-start-styles-spacing0-5 {
    --container-padding-inline-start: var(--spacing-0-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing1 */
  .astryx-layout__container-padding-inline-start-styles-spacing1 {
    --container-padding-inline-start: var(--spacing-1);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing1_5 */
  .astryx-layout__container-padding-inline-start-styles-spacing1-5 {
    --container-padding-inline-start: var(--spacing-1-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing2 */
  .astryx-layout__container-padding-inline-start-styles-spacing2 {
    --container-padding-inline-start: var(--spacing-2);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing3 */
  .astryx-layout__container-padding-inline-start-styles-spacing3 {
    --container-padding-inline-start: var(--spacing-3);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing4 */
  .astryx-layout__container-padding-inline-start-styles-spacing4 {
    --container-padding-inline-start: var(--spacing-4);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing5 */
  .astryx-layout__container-padding-inline-start-styles-spacing5 {
    --container-padding-inline-start: var(--spacing-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing6 */
  .astryx-layout__container-padding-inline-start-styles-spacing6 {
    --container-padding-inline-start: var(--spacing-6);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing7 */
  .astryx-layout__container-padding-inline-start-styles-spacing7 {
    --container-padding-inline-start: var(--spacing-7);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing8 */
  .astryx-layout__container-padding-inline-start-styles-spacing8 {
    --container-padding-inline-start: var(--spacing-8);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing9 */
  .astryx-layout__container-padding-inline-start-styles-spacing9 {
    --container-padding-inline-start: var(--spacing-9);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing10 */
  .astryx-layout__container-padding-inline-start-styles-spacing10 {
    --container-padding-inline-start: var(--spacing-10);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing11 */
  .astryx-layout__container-padding-inline-start-styles-spacing11 {
    --container-padding-inline-start: var(--spacing-11);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineStartStyles.spacing12 */
  .astryx-layout__container-padding-inline-start-styles-spacing12 {
    --container-padding-inline-start: var(--spacing-12);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing0 */
  .astryx-layout__container-padding-inline-end-styles-spacing0 {
    --container-padding-inline-end: var(--spacing-0);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing0_5 */
  .astryx-layout__container-padding-inline-end-styles-spacing0-5 {
    --container-padding-inline-end: var(--spacing-0-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing1 */
  .astryx-layout__container-padding-inline-end-styles-spacing1 {
    --container-padding-inline-end: var(--spacing-1);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing1_5 */
  .astryx-layout__container-padding-inline-end-styles-spacing1-5 {
    --container-padding-inline-end: var(--spacing-1-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing2 */
  .astryx-layout__container-padding-inline-end-styles-spacing2 {
    --container-padding-inline-end: var(--spacing-2);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing3 */
  .astryx-layout__container-padding-inline-end-styles-spacing3 {
    --container-padding-inline-end: var(--spacing-3);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing4 */
  .astryx-layout__container-padding-inline-end-styles-spacing4 {
    --container-padding-inline-end: var(--spacing-4);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing5 */
  .astryx-layout__container-padding-inline-end-styles-spacing5 {
    --container-padding-inline-end: var(--spacing-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing6 */
  .astryx-layout__container-padding-inline-end-styles-spacing6 {
    --container-padding-inline-end: var(--spacing-6);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing7 */
  .astryx-layout__container-padding-inline-end-styles-spacing7 {
    --container-padding-inline-end: var(--spacing-7);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing8 */
  .astryx-layout__container-padding-inline-end-styles-spacing8 {
    --container-padding-inline-end: var(--spacing-8);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing9 */
  .astryx-layout__container-padding-inline-end-styles-spacing9 {
    --container-padding-inline-end: var(--spacing-9);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing10 */
  .astryx-layout__container-padding-inline-end-styles-spacing10 {
    --container-padding-inline-end: var(--spacing-10);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing11 */
  .astryx-layout__container-padding-inline-end-styles-spacing11 {
    --container-padding-inline-end: var(--spacing-11);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingInlineEndStyles.spacing12 */
  .astryx-layout__container-padding-inline-end-styles-spacing12 {
    --container-padding-inline-end: var(--spacing-12);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing0 */
  .astryx-layout__container-padding-block-start-styles-spacing0 {
    --container-padding-block-start: var(--spacing-0);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing0_5 */
  .astryx-layout__container-padding-block-start-styles-spacing0-5 {
    --container-padding-block-start: var(--spacing-0-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing1 */
  .astryx-layout__container-padding-block-start-styles-spacing1 {
    --container-padding-block-start: var(--spacing-1);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing1_5 */
  .astryx-layout__container-padding-block-start-styles-spacing1-5 {
    --container-padding-block-start: var(--spacing-1-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing2 */
  .astryx-layout__container-padding-block-start-styles-spacing2 {
    --container-padding-block-start: var(--spacing-2);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing3 */
  .astryx-layout__container-padding-block-start-styles-spacing3 {
    --container-padding-block-start: var(--spacing-3);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing4 */
  .astryx-layout__container-padding-block-start-styles-spacing4 {
    --container-padding-block-start: var(--spacing-4);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing5 */
  .astryx-layout__container-padding-block-start-styles-spacing5 {
    --container-padding-block-start: var(--spacing-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing6 */
  .astryx-layout__container-padding-block-start-styles-spacing6 {
    --container-padding-block-start: var(--spacing-6);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing7 */
  .astryx-layout__container-padding-block-start-styles-spacing7 {
    --container-padding-block-start: var(--spacing-7);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing8 */
  .astryx-layout__container-padding-block-start-styles-spacing8 {
    --container-padding-block-start: var(--spacing-8);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing9 */
  .astryx-layout__container-padding-block-start-styles-spacing9 {
    --container-padding-block-start: var(--spacing-9);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing10 */
  .astryx-layout__container-padding-block-start-styles-spacing10 {
    --container-padding-block-start: var(--spacing-10);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing11 */
  .astryx-layout__container-padding-block-start-styles-spacing11 {
    --container-padding-block-start: var(--spacing-11);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockStartStyles.spacing12 */
  .astryx-layout__container-padding-block-start-styles-spacing12 {
    --container-padding-block-start: var(--spacing-12);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing0 */
  .astryx-layout__container-padding-block-end-styles-spacing0 {
    --container-padding-block-end: var(--spacing-0);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing0_5 */
  .astryx-layout__container-padding-block-end-styles-spacing0-5 {
    --container-padding-block-end: var(--spacing-0-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing1 */
  .astryx-layout__container-padding-block-end-styles-spacing1 {
    --container-padding-block-end: var(--spacing-1);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing1_5 */
  .astryx-layout__container-padding-block-end-styles-spacing1-5 {
    --container-padding-block-end: var(--spacing-1-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing2 */
  .astryx-layout__container-padding-block-end-styles-spacing2 {
    --container-padding-block-end: var(--spacing-2);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing3 */
  .astryx-layout__container-padding-block-end-styles-spacing3 {
    --container-padding-block-end: var(--spacing-3);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing4 */
  .astryx-layout__container-padding-block-end-styles-spacing4 {
    --container-padding-block-end: var(--spacing-4);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing5 */
  .astryx-layout__container-padding-block-end-styles-spacing5 {
    --container-padding-block-end: var(--spacing-5);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing6 */
  .astryx-layout__container-padding-block-end-styles-spacing6 {
    --container-padding-block-end: var(--spacing-6);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing7 */
  .astryx-layout__container-padding-block-end-styles-spacing7 {
    --container-padding-block-end: var(--spacing-7);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing8 */
  .astryx-layout__container-padding-block-end-styles-spacing8 {
    --container-padding-block-end: var(--spacing-8);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing9 */
  .astryx-layout__container-padding-block-end-styles-spacing9 {
    --container-padding-block-end: var(--spacing-9);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing10 */
  .astryx-layout__container-padding-block-end-styles-spacing10 {
    --container-padding-block-end: var(--spacing-10);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing11 */
  .astryx-layout__container-padding-block-end-styles-spacing11 {
    --container-padding-block-end: var(--spacing-11);
  }

  /* src/Layout/container.stylex.ts :: containerPaddingBlockEndStyles.spacing12 */
  .astryx-layout__container-padding-block-end-styles-spacing12 {
    --container-padding-block-end: var(--spacing-12);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing0 */
  .astryx-layout__padding-outer-xstyles-spacing0 {
    --layout-padding-outer-x: var(--spacing-0);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing0_5 */
  .astryx-layout__padding-outer-xstyles-spacing0-5 {
    --layout-padding-outer-x: var(--spacing-0-5);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing1 */
  .astryx-layout__padding-outer-xstyles-spacing1 {
    --layout-padding-outer-x: var(--spacing-1);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing1_5 */
  .astryx-layout__padding-outer-xstyles-spacing1-5 {
    --layout-padding-outer-x: var(--spacing-1-5);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing2 */
  .astryx-layout__padding-outer-xstyles-spacing2 {
    --layout-padding-outer-x: var(--spacing-2);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing3 */
  .astryx-layout__padding-outer-xstyles-spacing3 {
    --layout-padding-outer-x: var(--spacing-3);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing4 */
  .astryx-layout__padding-outer-xstyles-spacing4 {
    --layout-padding-outer-x: var(--spacing-4);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing5 */
  .astryx-layout__padding-outer-xstyles-spacing5 {
    --layout-padding-outer-x: var(--spacing-5);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing6 */
  .astryx-layout__padding-outer-xstyles-spacing6 {
    --layout-padding-outer-x: var(--spacing-6);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing7 */
  .astryx-layout__padding-outer-xstyles-spacing7 {
    --layout-padding-outer-x: var(--spacing-7);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing8 */
  .astryx-layout__padding-outer-xstyles-spacing8 {
    --layout-padding-outer-x: var(--spacing-8);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing9 */
  .astryx-layout__padding-outer-xstyles-spacing9 {
    --layout-padding-outer-x: var(--spacing-9);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing10 */
  .astryx-layout__padding-outer-xstyles-spacing10 {
    --layout-padding-outer-x: var(--spacing-10);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing11 */
  .astryx-layout__padding-outer-xstyles-spacing11 {
    --layout-padding-outer-x: var(--spacing-11);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterXStyles.spacing12 */
  .astryx-layout__padding-outer-xstyles-spacing12 {
    --layout-padding-outer-x: var(--spacing-12);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing0 */
  .astryx-layout__padding-outer-ystyles-spacing0 {
    --layout-padding-outer-y: var(--spacing-0);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing0_5 */
  .astryx-layout__padding-outer-ystyles-spacing0-5 {
    --layout-padding-outer-y: var(--spacing-0-5);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing1 */
  .astryx-layout__padding-outer-ystyles-spacing1 {
    --layout-padding-outer-y: var(--spacing-1);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing1_5 */
  .astryx-layout__padding-outer-ystyles-spacing1-5 {
    --layout-padding-outer-y: var(--spacing-1-5);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing2 */
  .astryx-layout__padding-outer-ystyles-spacing2 {
    --layout-padding-outer-y: var(--spacing-2);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing3 */
  .astryx-layout__padding-outer-ystyles-spacing3 {
    --layout-padding-outer-y: var(--spacing-3);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing4 */
  .astryx-layout__padding-outer-ystyles-spacing4 {
    --layout-padding-outer-y: var(--spacing-4);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing5 */
  .astryx-layout__padding-outer-ystyles-spacing5 {
    --layout-padding-outer-y: var(--spacing-5);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing6 */
  .astryx-layout__padding-outer-ystyles-spacing6 {
    --layout-padding-outer-y: var(--spacing-6);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing7 */
  .astryx-layout__padding-outer-ystyles-spacing7 {
    --layout-padding-outer-y: var(--spacing-7);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing8 */
  .astryx-layout__padding-outer-ystyles-spacing8 {
    --layout-padding-outer-y: var(--spacing-8);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing9 */
  .astryx-layout__padding-outer-ystyles-spacing9 {
    --layout-padding-outer-y: var(--spacing-9);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing10 */
  .astryx-layout__padding-outer-ystyles-spacing10 {
    --layout-padding-outer-y: var(--spacing-10);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing11 */
  .astryx-layout__padding-outer-ystyles-spacing11 {
    --layout-padding-outer-y: var(--spacing-11);
  }

  /* src/Layout/container.stylex.ts :: paddingOuterYStyles.spacing12 */
  .astryx-layout__padding-outer-ystyles-spacing12 {
    --layout-padding-outer-y: var(--spacing-12);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing0 */
  .astryx-layout__padding-inner-xstyles-spacing0 {
    --layout-padding-inner-x: var(--spacing-0);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing0_5 */
  .astryx-layout__padding-inner-xstyles-spacing0-5 {
    --layout-padding-inner-x: var(--spacing-0-5);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing1 */
  .astryx-layout__padding-inner-xstyles-spacing1 {
    --layout-padding-inner-x: var(--spacing-1);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing1_5 */
  .astryx-layout__padding-inner-xstyles-spacing1-5 {
    --layout-padding-inner-x: var(--spacing-1-5);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing2 */
  .astryx-layout__padding-inner-xstyles-spacing2 {
    --layout-padding-inner-x: var(--spacing-2);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing3 */
  .astryx-layout__padding-inner-xstyles-spacing3 {
    --layout-padding-inner-x: var(--spacing-3);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing4 */
  .astryx-layout__padding-inner-xstyles-spacing4 {
    --layout-padding-inner-x: var(--spacing-4);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing5 */
  .astryx-layout__padding-inner-xstyles-spacing5 {
    --layout-padding-inner-x: var(--spacing-5);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing6 */
  .astryx-layout__padding-inner-xstyles-spacing6 {
    --layout-padding-inner-x: var(--spacing-6);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing7 */
  .astryx-layout__padding-inner-xstyles-spacing7 {
    --layout-padding-inner-x: var(--spacing-7);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing8 */
  .astryx-layout__padding-inner-xstyles-spacing8 {
    --layout-padding-inner-x: var(--spacing-8);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing9 */
  .astryx-layout__padding-inner-xstyles-spacing9 {
    --layout-padding-inner-x: var(--spacing-9);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing10 */
  .astryx-layout__padding-inner-xstyles-spacing10 {
    --layout-padding-inner-x: var(--spacing-10);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing11 */
  .astryx-layout__padding-inner-xstyles-spacing11 {
    --layout-padding-inner-x: var(--spacing-11);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerXStyles.spacing12 */
  .astryx-layout__padding-inner-xstyles-spacing12 {
    --layout-padding-inner-x: var(--spacing-12);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing0 */
  .astryx-layout__padding-inner-ystyles-spacing0 {
    --layout-padding-inner-y: var(--spacing-0);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing0_5 */
  .astryx-layout__padding-inner-ystyles-spacing0-5 {
    --layout-padding-inner-y: var(--spacing-0-5);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing1 */
  .astryx-layout__padding-inner-ystyles-spacing1 {
    --layout-padding-inner-y: var(--spacing-1);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing1_5 */
  .astryx-layout__padding-inner-ystyles-spacing1-5 {
    --layout-padding-inner-y: var(--spacing-1-5);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing2 */
  .astryx-layout__padding-inner-ystyles-spacing2 {
    --layout-padding-inner-y: var(--spacing-2);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing3 */
  .astryx-layout__padding-inner-ystyles-spacing3 {
    --layout-padding-inner-y: var(--spacing-3);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing4 */
  .astryx-layout__padding-inner-ystyles-spacing4 {
    --layout-padding-inner-y: var(--spacing-4);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing5 */
  .astryx-layout__padding-inner-ystyles-spacing5 {
    --layout-padding-inner-y: var(--spacing-5);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing6 */
  .astryx-layout__padding-inner-ystyles-spacing6 {
    --layout-padding-inner-y: var(--spacing-6);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing7 */
  .astryx-layout__padding-inner-ystyles-spacing7 {
    --layout-padding-inner-y: var(--spacing-7);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing8 */
  .astryx-layout__padding-inner-ystyles-spacing8 {
    --layout-padding-inner-y: var(--spacing-8);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing9 */
  .astryx-layout__padding-inner-ystyles-spacing9 {
    --layout-padding-inner-y: var(--spacing-9);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing10 */
  .astryx-layout__padding-inner-ystyles-spacing10 {
    --layout-padding-inner-y: var(--spacing-10);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing11 */
  .astryx-layout__padding-inner-ystyles-spacing11 {
    --layout-padding-inner-y: var(--spacing-11);
  }

  /* src/Layout/container.stylex.ts :: paddingInnerYStyles.spacing12 */
  .astryx-layout__padding-inner-ystyles-spacing12 {
    --layout-padding-inner-y: var(--spacing-12);
  }

  /* src/Layout/container.stylex.ts :: containerMaxHeight */
  .astryx-layout__container-max-height {
    /* unresolved --container-max-height: maxHeight */
  }

  /* src/Layout/containerBlockBleed.stylex.ts :: containerBlockBleedStyles.publish */
  .astryx-layout__container-block-bleed-styles-publish {
    --_container-bleed-block-start: 0px;
    --_container-bleed-block-end: 0px;
  }

  /* src/Layout/containerCorners.stylex.ts :: containerCornerStyles.publish */
  .astryx-layout__container-corner-styles-publish {
    --container-corner-start-start: 0px;
    --container-corner-start-end: 0px;
    --container-corner-end-start: 0px;
    --container-corner-end-end: 0px;
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineVarStyles.0 */
  .astryx-layout__container-padding-inline-var-styles-0 {
    --container-padding-inline-start: var(--spacing-0);
    --container-padding-inline-end: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineVarStyles.0.5 */
  .astryx-layout__container-padding-inline-var-styles-0-5 {
    --container-padding-inline-start: var(--spacing-0-5);
    --container-padding-inline-end: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineVarStyles.1 */
  .astryx-layout__container-padding-inline-var-styles-1 {
    --container-padding-inline-start: var(--spacing-1);
    --container-padding-inline-end: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineVarStyles.1.5 */
  .astryx-layout__container-padding-inline-var-styles-1-5 {
    --container-padding-inline-start: var(--spacing-1-5);
    --container-padding-inline-end: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineVarStyles.2 */
  .astryx-layout__container-padding-inline-var-styles-2 {
    --container-padding-inline-start: var(--spacing-2);
    --container-padding-inline-end: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineVarStyles.3 */
  .astryx-layout__container-padding-inline-var-styles-3 {
    --container-padding-inline-start: var(--spacing-3);
    --container-padding-inline-end: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineVarStyles.4 */
  .astryx-layout__container-padding-inline-var-styles-4 {
    --container-padding-inline-start: var(--spacing-4);
    --container-padding-inline-end: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineVarStyles.5 */
  .astryx-layout__container-padding-inline-var-styles-5 {
    --container-padding-inline-start: var(--spacing-5);
    --container-padding-inline-end: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineVarStyles.6 */
  .astryx-layout__container-padding-inline-var-styles-6 {
    --container-padding-inline-start: var(--spacing-6);
    --container-padding-inline-end: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineVarStyles.8 */
  .astryx-layout__container-padding-inline-var-styles-8 {
    --container-padding-inline-start: var(--spacing-8);
    --container-padding-inline-end: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineVarStyles.10 */
  .astryx-layout__container-padding-inline-var-styles-10 {
    --container-padding-inline-start: var(--spacing-10);
    --container-padding-inline-end: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockStartVarStyles.0 */
  .astryx-layout__container-padding-block-start-var-styles-0 {
    --container-padding-block-start: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockStartVarStyles.0.5 */
  .astryx-layout__container-padding-block-start-var-styles-0-5 {
    --container-padding-block-start: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockStartVarStyles.1 */
  .astryx-layout__container-padding-block-start-var-styles-1 {
    --container-padding-block-start: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockStartVarStyles.1.5 */
  .astryx-layout__container-padding-block-start-var-styles-1-5 {
    --container-padding-block-start: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockStartVarStyles.2 */
  .astryx-layout__container-padding-block-start-var-styles-2 {
    --container-padding-block-start: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockStartVarStyles.3 */
  .astryx-layout__container-padding-block-start-var-styles-3 {
    --container-padding-block-start: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockStartVarStyles.4 */
  .astryx-layout__container-padding-block-start-var-styles-4 {
    --container-padding-block-start: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockStartVarStyles.5 */
  .astryx-layout__container-padding-block-start-var-styles-5 {
    --container-padding-block-start: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockStartVarStyles.6 */
  .astryx-layout__container-padding-block-start-var-styles-6 {
    --container-padding-block-start: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockStartVarStyles.8 */
  .astryx-layout__container-padding-block-start-var-styles-8 {
    --container-padding-block-start: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockStartVarStyles.10 */
  .astryx-layout__container-padding-block-start-var-styles-10 {
    --container-padding-block-start: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockEndVarStyles.0 */
  .astryx-layout__container-padding-block-end-var-styles-0 {
    --container-padding-block-end: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockEndVarStyles.0.5 */
  .astryx-layout__container-padding-block-end-var-styles-0-5 {
    --container-padding-block-end: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockEndVarStyles.1 */
  .astryx-layout__container-padding-block-end-var-styles-1 {
    --container-padding-block-end: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockEndVarStyles.1.5 */
  .astryx-layout__container-padding-block-end-var-styles-1-5 {
    --container-padding-block-end: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockEndVarStyles.2 */
  .astryx-layout__container-padding-block-end-var-styles-2 {
    --container-padding-block-end: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockEndVarStyles.3 */
  .astryx-layout__container-padding-block-end-var-styles-3 {
    --container-padding-block-end: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockEndVarStyles.4 */
  .astryx-layout__container-padding-block-end-var-styles-4 {
    --container-padding-block-end: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockEndVarStyles.5 */
  .astryx-layout__container-padding-block-end-var-styles-5 {
    --container-padding-block-end: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockEndVarStyles.6 */
  .astryx-layout__container-padding-block-end-var-styles-6 {
    --container-padding-block-end: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockEndVarStyles.8 */
  .astryx-layout__container-padding-block-end-var-styles-8 {
    --container-padding-block-end: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingBlockEndVarStyles.10 */
  .astryx-layout__container-padding-block-end-var-styles-10 {
    --container-padding-block-end: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterXVarStyles.0 */
  .astryx-layout__layout-padding-outer-xvar-styles-0 {
    --layout-padding-own-outer-x: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterXVarStyles.0.5 */
  .astryx-layout__layout-padding-outer-xvar-styles-0-5 {
    --layout-padding-own-outer-x: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterXVarStyles.1 */
  .astryx-layout__layout-padding-outer-xvar-styles-1 {
    --layout-padding-own-outer-x: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterXVarStyles.1.5 */
  .astryx-layout__layout-padding-outer-xvar-styles-1-5 {
    --layout-padding-own-outer-x: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterXVarStyles.2 */
  .astryx-layout__layout-padding-outer-xvar-styles-2 {
    --layout-padding-own-outer-x: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterXVarStyles.3 */
  .astryx-layout__layout-padding-outer-xvar-styles-3 {
    --layout-padding-own-outer-x: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterXVarStyles.4 */
  .astryx-layout__layout-padding-outer-xvar-styles-4 {
    --layout-padding-own-outer-x: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterXVarStyles.5 */
  .astryx-layout__layout-padding-outer-xvar-styles-5 {
    --layout-padding-own-outer-x: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterXVarStyles.6 */
  .astryx-layout__layout-padding-outer-xvar-styles-6 {
    --layout-padding-own-outer-x: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterXVarStyles.8 */
  .astryx-layout__layout-padding-outer-xvar-styles-8 {
    --layout-padding-own-outer-x: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterXVarStyles.10 */
  .astryx-layout__layout-padding-outer-xvar-styles-10 {
    --layout-padding-own-outer-x: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterYVarStyles.0 */
  .astryx-layout__layout-padding-outer-yvar-styles-0 {
    --layout-padding-own-outer-y: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterYVarStyles.0.5 */
  .astryx-layout__layout-padding-outer-yvar-styles-0-5 {
    --layout-padding-own-outer-y: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterYVarStyles.1 */
  .astryx-layout__layout-padding-outer-yvar-styles-1 {
    --layout-padding-own-outer-y: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterYVarStyles.1.5 */
  .astryx-layout__layout-padding-outer-yvar-styles-1-5 {
    --layout-padding-own-outer-y: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterYVarStyles.2 */
  .astryx-layout__layout-padding-outer-yvar-styles-2 {
    --layout-padding-own-outer-y: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterYVarStyles.3 */
  .astryx-layout__layout-padding-outer-yvar-styles-3 {
    --layout-padding-own-outer-y: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterYVarStyles.4 */
  .astryx-layout__layout-padding-outer-yvar-styles-4 {
    --layout-padding-own-outer-y: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterYVarStyles.5 */
  .astryx-layout__layout-padding-outer-yvar-styles-5 {
    --layout-padding-own-outer-y: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterYVarStyles.6 */
  .astryx-layout__layout-padding-outer-yvar-styles-6 {
    --layout-padding-own-outer-y: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterYVarStyles.8 */
  .astryx-layout__layout-padding-outer-yvar-styles-8 {
    --layout-padding-own-outer-y: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: layoutPaddingOuterYVarStyles.10 */
  .astryx-layout__layout-padding-outer-yvar-styles-10 {
    --layout-padding-own-outer-y: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStyles.0 */
  .astryx-layout__padding-inline-styles-0 {
    padding-inline-start: var(--spacing-0);
    padding-inline-end: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStyles.0.5 */
  .astryx-layout__padding-inline-styles-0-5 {
    padding-inline-start: var(--spacing-0-5);
    padding-inline-end: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStyles.1 */
  .astryx-layout__padding-inline-styles-1 {
    padding-inline-start: var(--spacing-1);
    padding-inline-end: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStyles.1.5 */
  .astryx-layout__padding-inline-styles-1-5 {
    padding-inline-start: var(--spacing-1-5);
    padding-inline-end: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStyles.2 */
  .astryx-layout__padding-inline-styles-2 {
    padding-inline-start: var(--spacing-2);
    padding-inline-end: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStyles.3 */
  .astryx-layout__padding-inline-styles-3 {
    padding-inline-start: var(--spacing-3);
    padding-inline-end: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStyles.4 */
  .astryx-layout__padding-inline-styles-4 {
    padding-inline-start: var(--spacing-4);
    padding-inline-end: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStyles.5 */
  .astryx-layout__padding-inline-styles-5 {
    padding-inline-start: var(--spacing-5);
    padding-inline-end: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStyles.6 */
  .astryx-layout__padding-inline-styles-6 {
    padding-inline-start: var(--spacing-6);
    padding-inline-end: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStyles.8 */
  .astryx-layout__padding-inline-styles-8 {
    padding-inline-start: var(--spacing-8);
    padding-inline-end: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStyles.10 */
  .astryx-layout__padding-inline-styles-10 {
    padding-inline-start: var(--spacing-10);
    padding-inline-end: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStyles.0 */
  .astryx-layout__padding-block-styles-0 {
    padding-block-start: var(--spacing-0);
    padding-block-end: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStyles.0.5 */
  .astryx-layout__padding-block-styles-0-5 {
    padding-block-start: var(--spacing-0-5);
    padding-block-end: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStyles.1 */
  .astryx-layout__padding-block-styles-1 {
    padding-block-start: var(--spacing-1);
    padding-block-end: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStyles.1.5 */
  .astryx-layout__padding-block-styles-1-5 {
    padding-block-start: var(--spacing-1-5);
    padding-block-end: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStyles.2 */
  .astryx-layout__padding-block-styles-2 {
    padding-block-start: var(--spacing-2);
    padding-block-end: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStyles.3 */
  .astryx-layout__padding-block-styles-3 {
    padding-block-start: var(--spacing-3);
    padding-block-end: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStyles.4 */
  .astryx-layout__padding-block-styles-4 {
    padding-block-start: var(--spacing-4);
    padding-block-end: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStyles.5 */
  .astryx-layout__padding-block-styles-5 {
    padding-block-start: var(--spacing-5);
    padding-block-end: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStyles.6 */
  .astryx-layout__padding-block-styles-6 {
    padding-block-start: var(--spacing-6);
    padding-block-end: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStyles.8 */
  .astryx-layout__padding-block-styles-8 {
    padding-block-start: var(--spacing-8);
    padding-block-end: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStyles.10 */
  .astryx-layout__padding-block-styles-10 {
    padding-block-start: var(--spacing-10);
    padding-block-end: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStartStyles.0 */
  .astryx-layout__padding-inline-start-styles-0 {
    padding-inline-start: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStartStyles.0.5 */
  .astryx-layout__padding-inline-start-styles-0-5 {
    padding-inline-start: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStartStyles.1 */
  .astryx-layout__padding-inline-start-styles-1 {
    padding-inline-start: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStartStyles.1.5 */
  .astryx-layout__padding-inline-start-styles-1-5 {
    padding-inline-start: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStartStyles.2 */
  .astryx-layout__padding-inline-start-styles-2 {
    padding-inline-start: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStartStyles.3 */
  .astryx-layout__padding-inline-start-styles-3 {
    padding-inline-start: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStartStyles.4 */
  .astryx-layout__padding-inline-start-styles-4 {
    padding-inline-start: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStartStyles.5 */
  .astryx-layout__padding-inline-start-styles-5 {
    padding-inline-start: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStartStyles.6 */
  .astryx-layout__padding-inline-start-styles-6 {
    padding-inline-start: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStartStyles.8 */
  .astryx-layout__padding-inline-start-styles-8 {
    padding-inline-start: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineStartStyles.10 */
  .astryx-layout__padding-inline-start-styles-10 {
    padding-inline-start: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineEndStyles.0 */
  .astryx-layout__padding-inline-end-styles-0 {
    padding-inline-end: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineEndStyles.0.5 */
  .astryx-layout__padding-inline-end-styles-0-5 {
    padding-inline-end: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineEndStyles.1 */
  .astryx-layout__padding-inline-end-styles-1 {
    padding-inline-end: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineEndStyles.1.5 */
  .astryx-layout__padding-inline-end-styles-1-5 {
    padding-inline-end: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineEndStyles.2 */
  .astryx-layout__padding-inline-end-styles-2 {
    padding-inline-end: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineEndStyles.3 */
  .astryx-layout__padding-inline-end-styles-3 {
    padding-inline-end: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineEndStyles.4 */
  .astryx-layout__padding-inline-end-styles-4 {
    padding-inline-end: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineEndStyles.5 */
  .astryx-layout__padding-inline-end-styles-5 {
    padding-inline-end: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineEndStyles.6 */
  .astryx-layout__padding-inline-end-styles-6 {
    padding-inline-end: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineEndStyles.8 */
  .astryx-layout__padding-inline-end-styles-8 {
    padding-inline-end: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: paddingInlineEndStyles.10 */
  .astryx-layout__padding-inline-end-styles-10 {
    padding-inline-end: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineStartVarStyles.0 */
  .astryx-layout__container-padding-inline-start-var-styles-0 {
    --container-padding-inline-start: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineStartVarStyles.0.5 */
  .astryx-layout__container-padding-inline-start-var-styles-0-5 {
    --container-padding-inline-start: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineStartVarStyles.1 */
  .astryx-layout__container-padding-inline-start-var-styles-1 {
    --container-padding-inline-start: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineStartVarStyles.1.5 */
  .astryx-layout__container-padding-inline-start-var-styles-1-5 {
    --container-padding-inline-start: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineStartVarStyles.2 */
  .astryx-layout__container-padding-inline-start-var-styles-2 {
    --container-padding-inline-start: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineStartVarStyles.3 */
  .astryx-layout__container-padding-inline-start-var-styles-3 {
    --container-padding-inline-start: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineStartVarStyles.4 */
  .astryx-layout__container-padding-inline-start-var-styles-4 {
    --container-padding-inline-start: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineStartVarStyles.5 */
  .astryx-layout__container-padding-inline-start-var-styles-5 {
    --container-padding-inline-start: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineStartVarStyles.6 */
  .astryx-layout__container-padding-inline-start-var-styles-6 {
    --container-padding-inline-start: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineStartVarStyles.8 */
  .astryx-layout__container-padding-inline-start-var-styles-8 {
    --container-padding-inline-start: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineStartVarStyles.10 */
  .astryx-layout__container-padding-inline-start-var-styles-10 {
    --container-padding-inline-start: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineEndVarStyles.0 */
  .astryx-layout__container-padding-inline-end-var-styles-0 {
    --container-padding-inline-end: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineEndVarStyles.0.5 */
  .astryx-layout__container-padding-inline-end-var-styles-0-5 {
    --container-padding-inline-end: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineEndVarStyles.1 */
  .astryx-layout__container-padding-inline-end-var-styles-1 {
    --container-padding-inline-end: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineEndVarStyles.1.5 */
  .astryx-layout__container-padding-inline-end-var-styles-1-5 {
    --container-padding-inline-end: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineEndVarStyles.2 */
  .astryx-layout__container-padding-inline-end-var-styles-2 {
    --container-padding-inline-end: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineEndVarStyles.3 */
  .astryx-layout__container-padding-inline-end-var-styles-3 {
    --container-padding-inline-end: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineEndVarStyles.4 */
  .astryx-layout__container-padding-inline-end-var-styles-4 {
    --container-padding-inline-end: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineEndVarStyles.5 */
  .astryx-layout__container-padding-inline-end-var-styles-5 {
    --container-padding-inline-end: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineEndVarStyles.6 */
  .astryx-layout__container-padding-inline-end-var-styles-6 {
    --container-padding-inline-end: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineEndVarStyles.8 */
  .astryx-layout__container-padding-inline-end-var-styles-8 {
    --container-padding-inline-end: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: containerPaddingInlineEndVarStyles.10 */
  .astryx-layout__container-padding-inline-end-var-styles-10 {
    --container-padding-inline-end: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStartStyles.0 */
  .astryx-layout__padding-block-start-styles-0 {
    padding-block-start: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStartStyles.0.5 */
  .astryx-layout__padding-block-start-styles-0-5 {
    padding-block-start: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStartStyles.1 */
  .astryx-layout__padding-block-start-styles-1 {
    padding-block-start: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStartStyles.1.5 */
  .astryx-layout__padding-block-start-styles-1-5 {
    padding-block-start: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStartStyles.2 */
  .astryx-layout__padding-block-start-styles-2 {
    padding-block-start: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStartStyles.3 */
  .astryx-layout__padding-block-start-styles-3 {
    padding-block-start: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStartStyles.4 */
  .astryx-layout__padding-block-start-styles-4 {
    padding-block-start: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStartStyles.5 */
  .astryx-layout__padding-block-start-styles-5 {
    padding-block-start: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStartStyles.6 */
  .astryx-layout__padding-block-start-styles-6 {
    padding-block-start: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStartStyles.8 */
  .astryx-layout__padding-block-start-styles-8 {
    padding-block-start: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockStartStyles.10 */
  .astryx-layout__padding-block-start-styles-10 {
    padding-block-start: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockEndStyles.0 */
  .astryx-layout__padding-block-end-styles-0 {
    padding-block-end: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockEndStyles.0.5 */
  .astryx-layout__padding-block-end-styles-0-5 {
    padding-block-end: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockEndStyles.1 */
  .astryx-layout__padding-block-end-styles-1 {
    padding-block-end: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockEndStyles.1.5 */
  .astryx-layout__padding-block-end-styles-1-5 {
    padding-block-end: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockEndStyles.2 */
  .astryx-layout__padding-block-end-styles-2 {
    padding-block-end: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockEndStyles.3 */
  .astryx-layout__padding-block-end-styles-3 {
    padding-block-end: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockEndStyles.4 */
  .astryx-layout__padding-block-end-styles-4 {
    padding-block-end: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockEndStyles.5 */
  .astryx-layout__padding-block-end-styles-5 {
    padding-block-end: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockEndStyles.6 */
  .astryx-layout__padding-block-end-styles-6 {
    padding-block-end: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockEndStyles.8 */
  .astryx-layout__padding-block-end-styles-8 {
    padding-block-end: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: paddingBlockEndStyles.10 */
  .astryx-layout__padding-block-end-styles-10 {
    padding-block-end: var(--spacing-10);
  }

  /* src/Layout/padding.stylex.ts :: sectionPaddingPropagationStyles.0 */
  .astryx-layout__section-padding-propagation-styles-0 {
    --_section-padding-propagated: var(--spacing-0);
  }

  /* src/Layout/padding.stylex.ts :: sectionPaddingPropagationStyles.0.5 */
  .astryx-layout__section-padding-propagation-styles-0-5 {
    --_section-padding-propagated: var(--spacing-0-5);
  }

  /* src/Layout/padding.stylex.ts :: sectionPaddingPropagationStyles.1 */
  .astryx-layout__section-padding-propagation-styles-1 {
    --_section-padding-propagated: var(--spacing-1);
  }

  /* src/Layout/padding.stylex.ts :: sectionPaddingPropagationStyles.1.5 */
  .astryx-layout__section-padding-propagation-styles-1-5 {
    --_section-padding-propagated: var(--spacing-1-5);
  }

  /* src/Layout/padding.stylex.ts :: sectionPaddingPropagationStyles.2 */
  .astryx-layout__section-padding-propagation-styles-2 {
    --_section-padding-propagated: var(--spacing-2);
  }

  /* src/Layout/padding.stylex.ts :: sectionPaddingPropagationStyles.3 */
  .astryx-layout__section-padding-propagation-styles-3 {
    --_section-padding-propagated: var(--spacing-3);
  }

  /* src/Layout/padding.stylex.ts :: sectionPaddingPropagationStyles.4 */
  .astryx-layout__section-padding-propagation-styles-4 {
    --_section-padding-propagated: var(--spacing-4);
  }

  /* src/Layout/padding.stylex.ts :: sectionPaddingPropagationStyles.5 */
  .astryx-layout__section-padding-propagation-styles-5 {
    --_section-padding-propagated: var(--spacing-5);
  }

  /* src/Layout/padding.stylex.ts :: sectionPaddingPropagationStyles.6 */
  .astryx-layout__section-padding-propagation-styles-6 {
    --_section-padding-propagated: var(--spacing-6);
  }

  /* src/Layout/padding.stylex.ts :: sectionPaddingPropagationStyles.8 */
  .astryx-layout__section-padding-propagation-styles-8 {
    --_section-padding-propagated: var(--spacing-8);
  }

  /* src/Layout/padding.stylex.ts :: sectionPaddingPropagationStyles.10 */
  .astryx-layout__section-padding-propagation-styles-10 {
    --_section-padding-propagated: var(--spacing-10);
  }

  /* src/Layout/paddingStyles.stylex.ts :: paddingStyles.0 */
  .astryx-layout__padding-styles-0 {
    padding-inline-start: var(--spacing-0);
    padding-inline-end: var(--spacing-0);
    padding-block-start: var(--spacing-0);
    padding-block-end: var(--spacing-0);
  }

  /* src/Layout/paddingStyles.stylex.ts :: paddingStyles.0.5 */
  .astryx-layout__padding-styles-0-5 {
    padding-inline-start: var(--spacing-0-5);
    padding-inline-end: var(--spacing-0-5);
    padding-block-start: var(--spacing-0-5);
    padding-block-end: var(--spacing-0-5);
  }

  /* src/Layout/paddingStyles.stylex.ts :: paddingStyles.1 */
  .astryx-layout__padding-styles-1 {
    padding-inline-start: var(--spacing-1);
    padding-inline-end: var(--spacing-1);
    padding-block-start: var(--spacing-1);
    padding-block-end: var(--spacing-1);
  }

  /* src/Layout/paddingStyles.stylex.ts :: paddingStyles.1.5 */
  .astryx-layout__padding-styles-1-5 {
    padding-inline-start: var(--spacing-1-5);
    padding-inline-end: var(--spacing-1-5);
    padding-block-start: var(--spacing-1-5);
    padding-block-end: var(--spacing-1-5);
  }

  /* src/Layout/paddingStyles.stylex.ts :: paddingStyles.2 */
  .astryx-layout__padding-styles-2 {
    padding-inline-start: var(--spacing-2);
    padding-inline-end: var(--spacing-2);
    padding-block-start: var(--spacing-2);
    padding-block-end: var(--spacing-2);
  }

  /* src/Layout/paddingStyles.stylex.ts :: paddingStyles.3 */
  .astryx-layout__padding-styles-3 {
    padding-inline-start: var(--spacing-3);
    padding-inline-end: var(--spacing-3);
    padding-block-start: var(--spacing-3);
    padding-block-end: var(--spacing-3);
  }

  /* src/Layout/paddingStyles.stylex.ts :: paddingStyles.4 */
  .astryx-layout__padding-styles-4 {
    padding-inline-start: var(--spacing-4);
    padding-inline-end: var(--spacing-4);
    padding-block-start: var(--spacing-4);
    padding-block-end: var(--spacing-4);
  }

  /* src/Layout/paddingStyles.stylex.ts :: paddingStyles.5 */
  .astryx-layout__padding-styles-5 {
    padding-inline-start: var(--spacing-5);
    padding-inline-end: var(--spacing-5);
    padding-block-start: var(--spacing-5);
    padding-block-end: var(--spacing-5);
  }

  /* src/Layout/paddingStyles.stylex.ts :: paddingStyles.6 */
  .astryx-layout__padding-styles-6 {
    padding-inline-start: var(--spacing-6);
    padding-inline-end: var(--spacing-6);
    padding-block-start: var(--spacing-6);
    padding-block-end: var(--spacing-6);
  }

  /* src/Layout/paddingStyles.stylex.ts :: paddingStyles.8 */
  .astryx-layout__padding-styles-8 {
    padding-inline-start: var(--spacing-8);
    padding-inline-end: var(--spacing-8);
    padding-block-start: var(--spacing-8);
    padding-block-end: var(--spacing-8);
  }

  /* src/Layout/paddingStyles.stylex.ts :: paddingStyles.10 */
  .astryx-layout__padding-styles-10 {
    padding-inline-start: var(--spacing-10);
    padding-inline-end: var(--spacing-10);
    padding-block-start: var(--spacing-10);
    padding-block-end: var(--spacing-10);
  }

  /* 官方 fromHostRadius 的 :dir(rtl) 条件值（由 parity 抽取器合并为数组） */
  .astryx-layout__from-host-radius:dir(rtl) {
    --_container-corner-start-start: var(--_container-host-radius-start-start, var(--_container-host-radius-top-right, var(--_container-host-radius)));
    --_container-corner-start-end: var(--_container-host-radius-start-end, var(--_container-host-radius-top-left, var(--_container-host-radius)));
    --_container-corner-end-start: var(--_container-host-radius-end-start, var(--_container-host-radius-bottom-right, var(--_container-host-radius)));
    --_container-corner-end-end: var(--_container-host-radius-end-end, var(--_container-host-radius-bottom-left, var(--_container-host-radius)));
  }
  /* containerBlockBleedStyles.publish 的条件值（:has 子元素出血） */
  .astryx-layout__container-block-bleed-styles-publish:has(> [data-container-corner]:first-child) {
    --_container-bleed-block-start: var(--container-padding-block-start, 0px);
  }
  .astryx-layout__container-block-bleed-styles-publish:has(> [data-container-corner]:last-child) {
    --_container-bleed-block-end: var(--container-padding-block-end, 0px);
  }
  .astryx-layout__container-block-bleed-styles-publish:has(> [data-container-corner]:first-child):has(> * [data-container-corner]) {
    --_container-bleed-block-start: 0px;
  }
  .astryx-layout__container-block-bleed-styles-publish:has(> [data-container-corner]:last-child):has(> * [data-container-corner]) {
    --_container-bleed-block-end: 0px;
  }
  /* containerCornerStyles.publish 的条件值 */
  .astryx-layout__container-corner-styles-publish:has(> [data-container-corner]:first-child) {
    --container-corner-start-start: var(--_container-corner-start-start, 0px);
    --container-corner-start-end: var(--_container-corner-start-end, 0px);
  }
  .astryx-layout__container-corner-styles-publish:has(> [data-container-corner]:last-child) {
    --container-corner-end-start: var(--_container-corner-end-start, 0px);
    --container-corner-end-end: var(--_container-corner-end-end, 0px);
  }
  .astryx-layout__container-corner-styles-publish:has(> [data-container-corner]:first-child):has(> * [data-container-corner]) {
    --container-corner-start-start: 0px;
    --container-corner-start-end: 0px;
  }
  .astryx-layout__container-corner-styles-publish:has(> [data-container-corner]:last-child):has(> * [data-container-corner]) {
    --container-corner-end-start: 0px;
    --container-corner-end-end: 0px;
  }
}
</style>
