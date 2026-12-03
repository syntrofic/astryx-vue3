<template>
  <!--
    字符串模式（官方 IconFromRegistry）：外层 <span> 承载稳定类名/尺寸/颜色/ARIA，
    <svg> 由解析出的图标条目渲染（内置兜底或主题/lucide 数据）。
    resolved 为 null 时和官方一样不渲染任何内容。
  -->
  <span
    v-if="isStringMode && resolved != null"
    :ref="setSpanEl"
    v-bind="spanProps">
    <IconEntryRenderer :entry="resolved" />
  </span>
  <!--
    组件模式（官方直接渲染 SVG 组件）：根元素就是传入的图标组件本身，
    Icon 把稳定类名、data-size/data-color、ARIA 与剩余 props 传给它。
  -->
  <component
    v-else-if="iconComponent != null"
    :is="iconComponent"
    :ref="setComponentRootEl"
    v-bind="componentProps" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Icon/Icon.tsx（523 行）+ ComponentIcon.tsx（71 行）

/**
 * @file Icon.vue
 * @input props：icon / color / size / variant / label / className / style / xstyle，
 *   以及官方 SVGProps 允许的其余属性（经 Vue attrs 透传）
 * @output 图标组件：字符串模式（语义名 → 注册表/主题/兜底解析，渲染在 astryx-icon span 内）
 *   或组件模式（直接渲染 SVG 组件）；稳定类名 .astryx-icon + data-size/data-color 反射、
 *   ARIA 规则（label → role="img" + aria-label；否则 aria-hidden="true"）
 * @position 核心实现；被其它组件的图标槽（ComponentIcon / renderIconSlot）复用
 *
 * 样式契约（docs/02 §3 / ADR-1/3/4）：
 * - 官方 `themeProps('icon', {size, color})` → class="astryx-icon" + data-size/data-color；
 * - 尺寸逐条来自 IconSize.stylex.ts：`var(--_icon-width, <rem>)` / `var(--_icon-height, <rem>)`，
 *   主题在 `components.icon['size:*']` 上写 width/height，经 derived-var 注册表落为私有变量；
 * - 字符串模式的 span 额外有 `font-size: min(--_icon-width, --_icon-height)`（1em 图稿跟随盒子）；
 * - 颜色映射逐条来自官方 colorStyles（--color-icon-* / --color-accent / inherit）。
 */

import {
  computed,
  shallowRef,
  toRef,
  useAttrs,
  watchPostEffect,
  type ComponentPublicInstance,
  type FunctionalComponent,
  type CSSProperties,
  type StyleValue,
} from 'vue';
import {isElement} from '../../composables/nodeType';
import {cx, themeProps} from '../../utils';
import {IconEntryRenderer} from './IconEntryRenderer';
import {useIconSize} from './IconDefaultSizeContext';
import type {IconProps, IconType} from './Icon.types';
import {
  resolveIcon,
  useIconThemeSource,
  warnOnce,
  type IconNodeValue,
} from './registry';

defineOptions({name: 'AstryxIcon', inheritAttrs: false});

const props = withDefaults(defineProps<IconProps>(), {
  color: 'inherit',
});

const attrs = useAttrs();

// ---------------------------------------------------------------------------
// 图标来源：官方 readGlyph —— icon 缺失时兼容其它图标库的 `name` prop
// ---------------------------------------------------------------------------

/** 官方 isGlyphSource 的 Vue 等价物：非空字符串 / 函数式组件 / 组件选项对象。 */
function isGlyphSource(value: unknown): boolean {
  return (
    (typeof value === 'string' && value !== '') ||
    typeof value === 'function' ||
    (typeof value === 'object' && value !== null)
  );
}

const glyphSource = computed<{
  icon: unknown;
  rest: Record<string, unknown>;
  usedNameProp: boolean;
}>(() => {
  const rawAttrs = attrs as Record<string, unknown>;
  const {class: _class, style: _style, ...rest} = rawAttrs;
  let icon: unknown = props.icon;
  if (icon == null && 'name' in rest && isGlyphSource(rest.name)) {
    icon = rest.name;
    const {name: _name, ...others} = rest;
    // 官方 useDevWarning('Icon', 'takes its glyph in `icon`, not `name` …', icon !== iconProp)
    warnOnce(
      'icon:name-prop',
      'takes its glyph in `icon`, not `name`. Pass it as icon, for example <Icon icon="close" />.',
    );
    return {icon, rest: others, usedNameProp: true};
  }
  return {icon, rest, usedNameProp: false};
});

const isStringMode = computed(() => typeof glyphSource.value.icon === 'string');

const themeSource = useIconThemeSource();
const size = useIconSize(toRef(props, 'size'));

/**
 * 字符串模式解析出的图标条目（官方 IconFromRegistry 的 resolvedIcon）。
 * 组件模式不解析注册表。
 */
const resolved = computed<IconNodeValue>(() => {
  if (!isStringMode.value) return undefined;
  return resolveIcon(glyphSource.value.icon as string, themeSource.value, {
    size: size.value,
    variant: props.variant,
  });
});

/**
 * Vue only falls through `class`, `style` and listeners onto a functional
 * component that declares no props (e.g. `@heroicons/vue` icons), which would
 * drop the stable data-size/data-color/ARIA attributes. Such glyphs render
 * through a cached bridge that declares empty props, so every attribute lands
 * on the glyph's root `<svg>`.
 */
const functionalBridges = new WeakMap<FunctionalComponent, FunctionalComponent>();
function bridgeFunctionalGlyph(glyph: IconType): IconType {
  if (typeof glyph !== 'function' || 'props' in glyph || '__vccOpts' in glyph) return glyph;
  const fn = glyph as FunctionalComponent;
  let bridge = functionalBridges.get(fn);
  if (bridge == null) {
    bridge = (_props, ctx) => fn(ctx.attrs, ctx);
    bridge.props = {};
    bridge.displayName = fn.displayName ?? fn.name;
    functionalBridges.set(fn, bridge);
  }
  return bridge;
}

const iconComponent = computed<IconType | null>(() => {
  if (isStringMode.value) return null;
  const glyph = glyphSource.value.icon as IconType | undefined;
  return glyph == null ? null : bridgeFunctionalGlyph(glyph);
});

// ---------------------------------------------------------------------------
// ARIA：官方 getIconA11yProps
// ---------------------------------------------------------------------------

type IconA11yProps =
  | {role: 'img'; 'aria-label': string}
  | {'aria-hidden': 'true'};

/**
 * 由 `label` 推导 ARIA：
 * - 非空 label → 有含义的图片：role="img" + aria-label，且不输出 aria-hidden
 *   （aria-hidden 会把元素移出可访问性树，可访问名称就失效了）；
 * - 省略/空字符串 → 装饰性默认：aria-hidden="true"。
 *
 * 结果在渲染时先于调用方 props 展开，因此调用方显式传入的 aria-hidden/role/aria-label 优先。
 */
function getIconA11yProps(label: string | undefined): IconA11yProps {
  return label != null && label !== ''
    ? {role: 'img', 'aria-label': label}
    : {'aria-hidden': 'true'};
}

const a11yProps = computed<IconA11yProps>(() => getIconA11yProps(props.label));

// ---------------------------------------------------------------------------
// 主题契约 + 类名 / 内联样式（等价官方 mergeProps 的优先级）
// ---------------------------------------------------------------------------

const theme = computed(() => {
  const {class: stableClass, ...data} = themeProps('icon', {
    size: size.value,
    color: props.color,
  });
  return {stableClass, data};
});

/** 合并 xstyle / style prop（官方 style 在 stylex 之后；Vue 的 class/style attrs 一并兼容）。 */
function normalizeStyleValue(...values: unknown[]): StyleValue | undefined {
  const parts: (CSSProperties | string)[] = [];
  const push = (value: unknown): void => {
    if (value == null || value === '') return;
    if (Array.isArray(value)) {
      for (const item of value) push(item);
      return;
    }
    if (typeof value === 'string' || typeof value === 'object') {
      parts.push(value as CSSProperties | string);
    }
  };
  for (const value of values) push(value);
  if (parts.length === 0) return undefined;
  return parts.length === 1 ? parts[0] : (parts as StyleValue);
}

const rootStyle = computed(() =>
  normalizeStyleValue(props.xstyle, props.style, attrs.style),
);

const callerClass = computed(() => attrs.class as string | string[] | Record<string, unknown> | undefined);

/** 组件模式根元素属性：ARIA → 主题反射 → class/style → 其余 props（后者覆盖前者，官方顺序）。 */
const componentProps = computed(() => ({
  ...a11yProps.value,
  ...theme.value.data,
  class: cx(theme.value.stableClass, props.className, callerClass.value),
  style: rootStyle.value,
  ...glyphSource.value.rest,
}));

/** Registry mode allows ARIA overrides and applies size and color after the remaining attributes. */
const spanProps = computed(() => ({
  ...a11yProps.value,
  ...glyphSource.value.rest,
  ...theme.value.data,
  class: cx(theme.value.stableClass, 'astryx-icon__wrapper', props.className, callerClass.value),
  style: rootStyle.value,
}));

// ---------------------------------------------------------------------------
// ref 转发（官方 ref：组件模式指向 SVG；字符串模式指向 span 内的 <svg>）
// ---------------------------------------------------------------------------

const rootEl = shallowRef<Element | null>(null);
let spanEl: HTMLElement | null = null;

function resolveElement(value: Element | ComponentPublicInstance | null): Element | null {
  if (isElement(value)) return value;
  const element: unknown = value?.$el;
  return isElement(element) ? element : null;
}

function syncSpanRef(): void {
  rootEl.value = spanEl?.querySelector('svg') ?? null;
}

function setSpanEl(value: Element | ComponentPublicInstance | null): void {
  spanEl = resolveElement(value) as HTMLElement | null;
  syncSpanRef();
}

function setComponentRootEl(value: Element | ComponentPublicInstance | null): void {
  rootEl.value = resolveElement(value);
}

// 图稿可能在 span 内变化（主题切换），变化后重新指向新的 <svg>（官方 attachSvgRef 语义）。
watchPostEffect(() => {
  void resolved.value;
  void themeSource.value;
  if (isStringMode.value) syncSpanRef();
});

/** 官方 ref 转发的 Vue 等价物：`iconRef.value.el` 即渲染出的 SVG 元素。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 Icon.tsx / IconSize.stylex.ts / colorStyles 逐条翻译
   * ========================================================================== */

  /* ---- styles.root（组件模式 svg 与字符串模式 span 共用） ------------------ */
  .astryx-icon {
    flex-shrink: 0;
  }

  /* ---- iconSizeStyles（组件模式：主题可通过 --_icon-width/height 改写） ---- */
  .astryx-icon[data-size='xsm'] {
    width: var(--_icon-width, 0.75rem);
    height: var(--_icon-height, 0.75rem);
  }
  .astryx-icon[data-size='sm'] {
    width: var(--_icon-width, 1rem);
    height: var(--_icon-height, 1rem);
  }
  .astryx-icon[data-size='md'] {
    width: var(--_icon-width, 1.25rem);
    height: var(--_icon-height, 1.25rem);
  }
  .astryx-icon[data-size='lg'] {
    width: var(--_icon-width, 1.5rem);
    height: var(--_icon-height, 1.5rem);
  }

  /* ---- styles.span（字符串模式包装） -------------------------------------- */
  .astryx-icon__wrapper {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  /* ---- registrySizeStyles（字符串模式：1em 图稿跟随盒子，取较小边） ------- */
  .astryx-icon__wrapper[data-size='xsm'] {
    font-size: min(var(--_icon-width, 0.75rem), var(--_icon-height, 0.75rem));
  }
  .astryx-icon__wrapper[data-size='sm'] {
    font-size: min(var(--_icon-width, 1rem), var(--_icon-height, 1rem));
  }
  .astryx-icon__wrapper[data-size='md'] {
    font-size: min(var(--_icon-width, 1.25rem), var(--_icon-height, 1.25rem));
  }
  .astryx-icon__wrapper[data-size='lg'] {
    font-size: min(var(--_icon-width, 1.5rem), var(--_icon-height, 1.5rem));
  }

  /* ---- colorStyles（官方 20 个颜色键） ------------------------------------ */
  .astryx-icon[data-color='primary'] {
    color: var(--color-icon-primary);
  }
  .astryx-icon[data-color='secondary'] {
    color: var(--color-icon-secondary);
  }
  .astryx-icon[data-color='tertiary'] {
    color: var(--color-icon-secondary);
  }
  .astryx-icon[data-color='disabled'] {
    color: var(--color-icon-disabled);
  }
  .astryx-icon[data-color='accent'] {
    color: var(--color-accent);
  }
  .astryx-icon[data-color='info'] {
    color: var(--color-icon-info);
  }
  .astryx-icon[data-color='success'] {
    color: var(--color-icon-success);
  }
  .astryx-icon[data-color='error'] {
    color: var(--color-icon-error);
  }
  .astryx-icon[data-color='warning'] {
    color: var(--color-icon-warning);
  }
  .astryx-icon[data-color='inherit'] {
    color: inherit;
  }
  .astryx-icon[data-color='blue'] {
    color: var(--color-icon-blue);
  }
  .astryx-icon[data-color='red'] {
    color: var(--color-icon-red);
  }
  .astryx-icon[data-color='green'] {
    color: var(--color-icon-green);
  }
  .astryx-icon[data-color='gray'] {
    color: var(--color-icon-gray);
  }
  .astryx-icon[data-color='cyan'] {
    color: var(--color-icon-cyan);
  }
  .astryx-icon[data-color='teal'] {
    color: var(--color-icon-teal);
  }
  .astryx-icon[data-color='yellow'] {
    color: var(--color-icon-yellow);
  }
  .astryx-icon[data-color='orange'] {
    color: var(--color-icon-orange);
  }
  .astryx-icon[data-color='pink'] {
    color: var(--color-icon-pink);
  }
  .astryx-icon[data-color='purple'] {
    color: var(--color-icon-purple);
  }
}
</style>
