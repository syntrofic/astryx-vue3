<template>
  <nav
    ref="rootEl"
    v-bind="rootAttrs"
    :data-testid="getDataTestId(props)"
    :class="className"
    :aria-label="label">
    <ul class="astryx-outline__list" role="list">
      <li
        v-for="item in props.items"
        :key="item.id"
        class="astryx-outline__list-item"
        role="listitem">
        <component
          :is="linkComponent"
          :href="`#${item.id}`"
          :aria-current="item.id === resolvedActiveId ? 'location' : undefined"
          v-bind="itemTheme(item)"
          @click="handleClick(item.id, $event)"
          @keydown="handleKeyDown(item.id, $event)">
          <span class="astryx-outline__label" v-bind="cutTextProps(item.label)">{{ item.label }}</span>
        </component>
      </li>
    </ul>

    <div class="astryx-outline__track" aria-hidden="true">
      <span class="astryx-outline__divider-line" />
    </div>
    <span
      v-bind="indicatorTheme"
      class="astryx-outline__indicator"
      aria-hidden="true" />
  </nav>
</template>

<script setup lang="ts">
import {cutTextProps} from '../../utils/textDirection';
import {getDataTestId} from '../../utils/getDataTestId';
import {computed, toValue, useTemplateRef} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {devPropError, usePressFeedback} from '../../composables';
import {useLinkComponent} from '../Link';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Outline/Outline.generated';
import type {OutlineItem, OutlineProps} from './Outline.types';
import {useScrollSpy} from './useScrollSpy';
import './pressRelease.css';

registerEnglishFallback(english);

/**
 * Outline — 文档大纲导航（目录 / table of contents）。
 *
 * 官方来源：`@astryxdesign/core@0.7.17 src/Outline/Outline.tsx`（515 行）
 * + `src/Outline/useScrollSpy.ts`（436 行）+ `Outline.doc.mjs`。
 *
 * DOM 契约（与官方 SSR 逐字符一致）：
 * ```html
 * <nav class="astryx-outline" data-density="default" aria-label="Table of contents">
 *   <ul role="list">
 *     <li role="listitem">
 *       <a class="astryx-outline-item" data-astryx-pressable="" href="#id"
 *          data-active="active" data-level="2" aria-current="location">…</a>
 *     </li>
 *   </ul>
 *   <div aria-hidden="true"><span /></div>
 *   <span class="astryx-outline-indicator" aria-hidden="true" />
 * </nav>
 * ```
 *
 * 已移植：
 * - 扁平 `items` + 按 heading level 缩进的锚点链接、密度变体（default/compact）；
 * - `aria-current="location"`（官方语义，不是 `page`）；
 * - 受控 `activeId` / 非受控滚动监听（`useScrollSpy`，与官方同样是
 *   scroll + rAF 实时测量；滚动根探测、`offset`、`scroll-margin-top` 叠加、
 *   顶部/底部兜底）；
 * - 点击/键盘（每个链接是普通 Tab 停点，Enter/Space 激活；无方向键/Home/End 移动）；
 * - 单一导航路径与 `onNavigateStart`/`onNavigateEnd`、`onActiveIdChange`；
 * - 滑动指示器轨道（CSS Anchor Positioning：`anchor-name` + `anchor()`/`anchor-size()`）；
 * - `focusOutlineStyles` 焦点环与 `interactionOverlayStyles` hover/按压覆盖层
 *   （官方共享模块，Vue 无法跨模块复用原子类 → 内联到本组件 CSS）；
 * - LinkProvider 多态链接（`useLinkComponent`：自定义 router 组件 / 原生 `<a>`）。
 *
 * 动画（2026-11-25，P1-M5）：平滑滚动/瞬时的 Reduce Motion 判定改走共享 motion 层
 * `reducedMotionFade(target)`（系统偏好 + 主题 `data-astryx-reduced-motion`）；
 * 指示器位置/过渡本身与官方同为 CSS Anchor Positioning + CSS transition。
 *
 * i18n：`label` 缺省值来自 `generated-english/Outline` 的 `@astryx.outline.label`
 * （`useComponentTranslator`，见下方 `t`）。
 */
defineOptions({name: 'Outline', inheritAttrs: true});

const props = withDefaults(defineProps<OutlineProps>(), {
  activeId: undefined,
  label: undefined,
  density: 'default',
  offset: 0,
  scrollContainerRef: undefined,
  hasScrollOnClick: true,
  xstyle: undefined,
});

const emit = defineEmits<{
  /** 官方 `onActiveIdChange`：滚动监听或点击改变 active 项时调用。 */
  activeIdChange: [id: string];
  /** 供 `v-model:active-id` 使用，与 activeIdChange 同载荷。 */
  'update:activeId': [id: string];
  /** 官方 `onNavigateStart`：导航开始（滚动前）。 */
  navigateStart: [id: string];
  /** 官方 `onNavigateEnd`：导航结束（滚动停止或被打断），每次 start 必配对。 */
  navigateEnd: [id: string];
}>();

/** 官方 i18n 目录键 `@astryx.outline.label`（generated-english/Outline）。 */
const t = useComponentTranslator();

if (!Array.isArray(props.items)) {
  throw devPropError(
    'Outline',
    'items',
    'must be an array of headings, for example ' +
      ':items="[{id: \'intro\', label: \'Introduction\', level: 1}]".',
  );
}

const rootEl = useTemplateRef<HTMLElement>('rootEl');
const linkComponent = useLinkComponent();
const pressable = usePressFeedback();

const label = computed(() => props.label ?? t('@astryx.outline.label'));
const indicatorTheme = themeProps('outline-indicator');
/**
 * 根元素属性：稳定类名 + data-density（官方 themeProps），xstyle 仅在提供时
 * 合入内联 style —— 不绑定 `:style="undefined"`，否则 Vue SSR 会输出
 * `style=""`（官方 SSR 没有 style 属性，parity:dom 会报差异）。
 */
const rootAttrs = computed(() => {
  const base: Record<string, unknown> = {
    ...themeProps('outline', {density: props.density}),
  };
  const style = toStyle(props.xstyle);
  if (style != null) {
    base.style = style;
  }
  return base;
});

/** 官方 `scrollContainerRef`（React.RefObject）的 Vue 等价物：元素 / Ref / getter。 */
function resolveScrollContainer(): HTMLElement | null {
  const value = props.scrollContainerRef;
  return value == null ? null : (toValue(value) ?? null);
}

const {activeId: resolvedActiveId, scrollTo} = useScrollSpy({
  activeId: () => props.activeId,
  items: () => props.items,
  onActiveIdChange: id => {
    emit('activeIdChange', id);
    emit('update:activeId', id);
  },
  rootRef: rootEl,
  offset: () => props.offset,
  scrollContainerRef: resolveScrollContainer,
  hasScrollOnClick: () => props.hasScrollOnClick,
  onNavigateStart: id => emit('navigateStart', id),
  onNavigateEnd: id => emit('navigateEnd', id),
});

/** 条目上的稳定类名 + data-* 反射 + pressable 标记（官方 themeProps + {...pressable}）。 */
function itemTheme(item: OutlineItem) {
  return {
    ...themeProps('outline-item', {
      active: item.id === resolvedActiveId.value ? 'active' : null,
      level: item.level,
    }),
    ...pressable,
  };
}

/**
 * 被跟随的站内链接会把顺序焦点起点移到目标，下一次 Tab 继续落在该章节内。
 * Outline 取消了链接默认跳转、自己滚动，因此用「不滚动的 focus」恢复该行为
 * （WCAG 2.4.3）。本来不可聚焦的目标只被脚本临时设为可聚焦。
 */
function moveFocusTo(id: string): void {
  const target = document.getElementById(id);
  if (target == null) {
    return;
  }
  // 已可聚焦的目标（链接、按钮）保持在 Tab 顺序里的位置；只有拒绝聚焦的
  // 目标才由脚本设为可聚焦。调用方自己的 tabindex 永远不被覆盖。
  target.focus({preventScroll: true});
  if (document.activeElement !== target && !target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1');
    target.focus({preventScroll: true});
  }
}

/**
 * 点击与键盘激活共用的唯一导航路径：压入 hash，再交给滚动监听的 `scrollTo`
 * （它负责导航回调与滚动结束后的指示器落点）。
 */
function navigate(id: string): void {
  if (scrollTo(id)) {
    window.history.pushState(null, '', `#${id}`);
    moveFocusTo(id);
  }
}

/** 是否带有需要交给浏览器的修饰键组合（新标签页打开等）。 */
function hasModifier(event: MouseEvent | KeyboardEvent): boolean {
  return event.metaKey || event.altKey || event.ctrlKey || event.shiftKey;
}

function handleClick(id: string, event: MouseEvent): void {
  // 带修饰键的点击交给浏览器处理，不触碰 active 状态。
  if (event.defaultPrevented || hasModifier(event)) {
    return;
  }
  // 目标不在 DOM（懒渲染 / 虚拟化内容）时没有可滚、可激活的对象：交给浏览器
  // 原生 fragment 导航（URL 仍会更新），而不是把点击吞成死链接。
  if (document.getElementById(id) == null) {
    return;
  }
  // 抑制锚点默认跳转：滚动归我们（或 hasScrollOnClick={false} 时有意交给消费方）。
  event.preventDefault();
  navigate(id);
}

function handleKeyDown(id: string, event: KeyboardEvent): void {
  // Enter 是链接的原生激活（会变成 click）；Space 不是，这里补上以匹配按钮式外观。
  if (event.key !== ' ' && event.key !== 'Spacebar') {
    return;
  }
  if (event.defaultPrevented || hasModifier(event)) {
    return;
  }
  // preventDefault 一举两得：阻止页面滚动，并告诉 useScrollSpy 这次 Space 是激活
  // 而非手动滚动。
  event.preventDefault();
  navigate(id);
}

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * Outline.tsx :: styles.root
   * ======================================================================== */
  .astryx-outline {
    display: flex;
    flex-direction: row;
    position: relative;
    gap: var(--spacing-0-5);
    width: 100%;
  }

  /* Outline.tsx :: styles.track */
  .astryx-outline__track {
    position: relative;
    width: 2px;
    flex-shrink: 0;
    order: -1;
  }

  /* Outline.tsx :: styles.dividerLine */
  .astryx-outline__divider-line {
    position: absolute;
    top: 0;
    bottom: 0;
    inset-inline-start: 0;
    width: 2px;
    background-color: var(--color-border);
    border-radius: var(--radius-full);
    pointer-events: none;
  }

  /* Outline.tsx :: styles.indicator（CSS Anchor Positioning 跟随 active 链接） */
  .astryx-outline-indicator {
    position: absolute;
    inset-inline-start: 0;
    width: 2px;
    background-color: var(--color-icon-primary);
    border-radius: var(--radius-full);
    pointer-events: none;
    z-index: 1;
    position-anchor: --outline-active;
    top: anchor(--outline-active top, 0px);
    height: anchor-size(--outline-active height, 0px);
    transition-property: top, height;
    transition-duration: var(--duration-fast-min);
    transition-timing-function: var(--ease-standard);
  }

  /* 减弱动效下指示器在任何指针设备上都不移动。 */
  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-outline-indicator {
      transition-duration: 0s;
    }
  }
  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-outline-indicator {
      transition-duration: 0s;
    }
  }

  /* Outline.tsx :: styles.list */
  .astryx-outline__list {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-0-5);
    margin: 0;
    padding: 0;
    list-style: none;
    flex: 1;
    min-width: 0;
  }

  /* Outline.tsx :: styles.item */
  .astryx-outline__list-item {
    list-style-type: none;
    margin: 0;
    padding: 0;
  }

  /* ==========================================================================
   * Outline.tsx :: styles.link + focusOutlineStyles.focusVisible
   *             + interactionOverlayStyles.backgroundColor（共享模块内联）
   *             + densityStyles[density] + getIndentStyle(level)
   * ======================================================================== */
  .astryx-outline-item {
    align-items: center;
    border-radius: var(--radius-element);
    box-sizing: border-box;
    color: var(--color-text-secondary);
    cursor: pointer;
    display: flex;
    font-weight: var(--font-weight-normal);
    position: relative;
    text-align: start;
    text-decoration: none;
    transition-duration: var(--duration-fast);
    transition-property: background-color, color;
    transition-timing-function: var(--ease-standard);
    width: 100%;
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    /* focusOutlineStyles.focusVisible 的默认臂 */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
    /* interactionOverlayStyles.backgroundColor：按下强度与按压画 */
    --astryx-press-alpha: 0;
    --_press-paint: color-mix(in srgb, var(--color-overlay-pressed) calc(var(--astryx-press-alpha) * 100%), transparent);
    --_press-paint-image: linear-gradient(var(--_press-paint), var(--_press-paint));
    /* densityStyles.default */
    padding-block: var(--spacing-2);
    padding-inline-end: var(--spacing-2);
    /* getIndentStyle 的 default 分支（level 越界时落到 level4） */
    padding-inline-start: var(--spacing-12);
  }

  /* densityStyles.compact */
  .astryx-outline[data-density='compact'] .astryx-outline-item {
    padding-block: var(--spacing-1);
    padding-inline-end: var(--spacing-2);
  }

  /* indentStyles：官方 getIndentStyle(level) = clamp(level - 1 || 1, 1, 4) */
  .astryx-outline-item[data-level='1'],
  .astryx-outline-item[data-level='2'] {
    padding-inline-start: var(--spacing-3);
  }
  .astryx-outline-item[data-level='3'] {
    padding-inline-start: var(--spacing-7);
  }
  .astryx-outline-item[data-level='4'] {
    padding-inline-start: var(--spacing-11);
  }
  .astryx-outline-item[data-level='5'],
  .astryx-outline-item[data-level='6'] {
    padding-inline-start: var(--spacing-12);
  }

  /* styles.link 的 cursor 条件臂 */
  .astryx-outline-item:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  .astryx-outline-item:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* styles.link 的 hover 颜色臂 */
  @media (hover: hover) {
    .astryx-outline-item:hover:where(:not(:disabled, [aria-disabled='true'])) {
      color: var(--color-text-primary);
    }
  }

  /* 减弱动效下 hover/current 颜色在任何指针设备上立即变化。 */
  @media (prefers-reduced-motion: reduce) and (pointer: coarse) {
    .astryx-outline-item {
      transition-duration: 0s;
    }
  }
  @media (prefers-reduced-motion: reduce) and (not (pointer: coarse)) {
    .astryx-outline-item {
      transition-duration: 0s;
    }
  }

  /* styles.activeLink + styles.activeAnchor（同一 active 元素上两个原子类） */
  .astryx-outline-item[data-active='active'] {
    color: var(--color-text-primary);
    font-weight: var(--font-weight-semibold);
    anchor-name: --outline-active;
  }

  /* styles.label */
  .astryx-outline__label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* ==========================================================================
   * interactionOverlayStyles.backgroundColor（hover / 鼠标 :active / 触摸按压）
   * 条件顺序 = 官方组合顺序：默认 hover → :active → coarse 覆盖 → 控制器属性。
   * ======================================================================== */
  .astryx-outline-item:where(:not(:disabled, [aria-disabled='true'])):active {
    background-color: var(--color-overlay-pressed);
  }
  @media (pointer: coarse) {
    .astryx-outline-item:where(:not(:disabled, [aria-disabled='true'])):active {
      background-color: transparent;
    }
  }
  @media (hover: hover) {
    .astryx-outline-item:where(:not(:disabled, [aria-disabled='true'])):hover {
      background-color: var(--color-overlay-hover);
    }
    .astryx-outline-item:where(:not(:disabled, [aria-disabled='true'])):active {
      background-color: var(--color-overlay-pressed);
    }
  }
  @media (hover: hover) and (pointer: coarse) {
    .astryx-outline-item:where(:not(:disabled, [aria-disabled='true'])):active {
      background-color: transparent;
    }
  }
  /* 触摸按压控制器把强度写成 1，颜色臂让位给按压画（官方注释）。 */
  .astryx-outline-item:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='on'],
  .astryx-outline-item:where(:not(:disabled, [aria-disabled='true']))[data-astryx-press='fading'] {
    --astryx-press-alpha: 1;
    background-color: transparent;
    background-image: var(--_press-paint-image);
  }
}
</style>
