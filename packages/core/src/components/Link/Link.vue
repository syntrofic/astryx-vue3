<template>
  <LinkTooltipWrapper :content="props.tooltip">
    <component :is="rootTag" :ref="setRootEl" v-bind="rootProps()">
      <Text
        :type="props.type"
        :size="props.size"
        :weight="props.weight"
        :color="labelColor"
        :display="props.display"
        :max-lines="props.maxLines"
        class="astryx-link__label">
        <slot />
      </Text>
      <template v-if="isExternalWithIcon">
        <Icon
          icon="externalLink"
          size="xsm"
          color="inherit"
          class="astryx-link__external-icon"
          :class="{'astryx-link__external-icon--in-clamped-text': isInClampedText}" />
        <VisuallyHidden>{{ newTabLabel }}</VisuallyHidden>
      </template>
    </component>
  </LinkTooltipWrapper>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Link/Link.tsx（548 行）+ Link/index.ts

/**
 * @file Link.vue
 * @input props：as / label / href / hasUnderline / isDisabled / isExternalLink /
 *   newTabLabel / target / rel / download / referrerPolicy / onClick / tooltip /
 *   isStandalone / type / size / weight / color / display / maxLines
 * @output 样式化链接：默认 <a>，无 href（且非禁用）时渲染 <button>；
 *   稳定类名 .astryx-link + data-color 反射；多态 LinkComponent（LinkProvider/as）
 * @position 核心实现；被 index.ts 导出，供 Button 等复用（尚未移植）。
 *
 * 三种渲染分支（官方 renderAsButton / isDisabled / 常规）合并在单一根元素上，
 * 差异全部由 linkAttrs 计算；子内容（Text + 外链图标 + 视觉隐藏文案）只写一次。
 */

import {computed, inject, normalizeStyle, shallowRef, useAttrs, type Component, type StyleValue} from 'vue';
import {cx, themeDataAttributes, themeProps} from '../../utils';
import {useInteractiveRole, usePressFeedback, pressableProps} from '../../composables';
import Text from '../Text/Text.vue';
import {TextClampContext} from '../Text/textClampContext';
import type {TextColor} from '../Text/Text.types';
import {VisuallyHidden} from '../VisuallyHidden';
import {resolveAnchor} from '../Layer';
import {Icon} from '../Icon';
import {injectLinkContext} from './LinkContext';
import LinkTooltipWrapper from './LinkTooltipWrapper.vue';
import {computeTargetAndRel} from './computeTargetAndRel';
import {isSafeDestination} from './safeUrl';
import {useLinkComponent} from './useLinkComponent';
import {
  registerEnglishFallback,
  useComponentTranslator,
} from '../../i18n';
import english from '../../i18n/generated-english/Link/Link.generated';
import type {LinkComponentType, LinkProps} from './Link.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxLink', inheritAttrs: false});

// 官方 usePressFeedback()：安装共享触摸按压控制器（副作用 hook 返回固定 pressableProps）。
usePressFeedback();

const props = withDefaults(defineProps<LinkProps>(), {
  hasUnderline: false,
  isDisabled: false,
  isExternalLink: false,
  isStandalone: false,
  type: 'body',
  color: 'accent',
  display: 'inline',
  maxLines: 0,
});

const attrs = useAttrs();
const t = useComponentTranslator();
// ---------------------------------------------------------------------------
// role / target / rel（官方 useInteractiveRole / computeTargetAndRel）
// ---------------------------------------------------------------------------
const role = useInteractiveRole({
  href: () => props.href,
  onClick: () => props.onClick as unknown as ((...args: never[]) => unknown) | null | undefined,
  isDisabled: () => props.isDisabled,
});
const renderAsButton = computed(
  () => role.value === 'button' || (role.value === 'inert' && props.href == null),
);
const isExternalWithIcon = computed(
  () => props.isExternalLink && !renderAsButton.value,
);
const targetRel = computed(() =>
  computeTargetAndRel(
    props.isExternalLink ? '_blank' : props.target,
    props.rel,
  ),
);

// ---------------------------------------------------------------------------
// 多态根组件（官方 useLinkComponent：as → LinkProvider → 'a'）
// 禁用链接刻意跳过 router LinkComponent（官方注释：禁用链接不导航）。
// ---------------------------------------------------------------------------
const linkContext = injectLinkContext();
const rawComponent = computed<LinkComponentType>(
  () => props.as ?? linkContext.value?.component ?? 'a',
);
const isNativeAnchor = computed(() => rawComponent.value === 'a');
const linkComponent = useLinkComponent(computed(() => props.as));
const rootTag = computed<string | Component>(() => {
  if (renderAsButton.value) {
    return 'button';
  }
  if (props.isDisabled) {
    return 'a';
  }
  return isNativeAnchor.value ? 'a' : linkComponent.value;
});

// 目的地校验：原生 anchor 不渲染被拒的 href（SafeLink 语义）；自定义组件由 wrapper 校验。
const hrefAttr = computed<string | undefined>(() => {
  if (renderAsButton.value || props.isDisabled) {
    return undefined;
  }
  if (isNativeAnchor.value) {
    return isSafeDestination(props.href) && isSafeDestination(attrs.to) ? props.href : undefined;
  }
  return props.href;
});
const rendersCustomLink = computed(() =>
  !renderAsButton.value && !props.isDisabled && !isNativeAnchor.value,
);
const resourceAttrs = computed(() => rendersCustomLink.value
  ? {download: props.download, referrerPolicy: props.referrerPolicy}
  : {
      download: props.download === true ? '' : props.download === false ? undefined : props.download,
      referrerpolicy: props.referrerPolicy,
    },
);

// ---------------------------------------------------------------------------
// TextClampContext（官方 Link 读取外层 Text 的 clamp，仅 inline + 未自行 truncate 时生效）
// ---------------------------------------------------------------------------
const injectedClamp = inject(TextClampContext, false);
const isInClampedTextBase = computed(() =>
  typeof injectedClamp === 'object' && injectedClamp !== null && 'value' in injectedClamp
    ? injectedClamp.value
    : injectedClamp,
);
const isInClampedText = computed(
  () =>
    isInClampedTextBase.value &&
    props.display === 'inline' &&
    props.maxLines === 0,
);

// 官方 labelColor：根元素已画色的颜色让 label 继承，保证 label/下划线/图标同色。
const BUILTIN_LINK_COLORS: ReadonlySet<TextColor> = new Set<TextColor>([
  'primary',
  'secondary',
  'disabled',
  'placeholder',
  'accent',
  'inherit',
]);
const labelColor = computed<TextColor>(() =>
  BUILTIN_LINK_COLORS.has(props.color) ? 'inherit' : props.color,
);

// 官方 newTabLabel = props.newTabLabel ?? t('@astryx.link.newTab')。
const newTabLabel = computed(
  () => props.newTabLabel ?? t('@astryx.link.newTab'),
);

// ---------------------------------------------------------------------------
// 根元素 ref（tooltip 锚点 / 未来 ref 转发）
// ---------------------------------------------------------------------------
const rootEl = shallowRef<HTMLElement | null>(null);
function setRootEl(node: unknown): void {
  rootEl.value = resolveAnchor(node);
}

// ---------------------------------------------------------------------------
// 主题契约 / 类名 / 内联样式
// ---------------------------------------------------------------------------
const theme = computed(() => themeProps('link', {color: props.color}));
// 官方 reflectedAttributes 在 {...props} 之后展开（data-color 优先于调用方同名 data-*）。
const reflectedAttrs = computed(() => themeDataAttributes({color: props.color}));

const linkAttrs = computed<Record<string, unknown>>(() => {
  if (renderAsButton.value) {
    // 官方 disabledButtonProps：role undefined（保留原生 button 角色）+ aria-disabled。
    return {
      type: 'button',
      'aria-label': props.label || undefined,
      'aria-disabled': props.isDisabled ? true : undefined,
      ...(props.isDisabled ? {} : pressableProps),
    };
  }
  if (props.isDisabled) {
    // 官方 disabledAnchorProps：可聚焦、保留 link 角色、读作 disabled。
    return {
      role: 'link',
      tabindex: 0,
      'aria-label': props.label || undefined,
      'aria-disabled': true,
    };
  }
  return {
    href: hrefAttr.value,
    target: targetRel.value.target,
    rel: targetRel.value.rel,
    'aria-label': props.label || undefined,
    'aria-disabled': props.isDisabled || undefined,
    tabindex: props.isDisabled ? -1 : undefined,
    ...pressableProps,
  };
});

function rootClass(): string {
  return cx(
    theme.value.class,
    renderAsButton.value && 'astryx-link--button',
    !renderAsButton.value && isInClampedText.value && 'astryx-link--in-clamped-text',
    props.hasUnderline && 'astryx-link--underline',
    props.isStandalone && 'astryx-link--standalone',
    props.isDisabled && 'astryx-link--disabled',
    props.maxLines > 0 && 'astryx-link--truncating',
    props.className,
    attrs.class as string | undefined,
  );
}

// ---------------------------------------------------------------------------
// 事件（官方 onClick；禁用时 disabledInteractionProps 拦截 click 与 Enter/Space）
// ---------------------------------------------------------------------------
function blockClick(event: MouseEvent): void {
  event.preventDefault();
  event.stopPropagation();
}

function handleClick(event: MouseEvent): void {
  if (props.isDisabled) {
    blockClick(event);
    return;
  }
  props.onClick?.(event);
}

function handleKeyDown(event: KeyboardEvent): void {
  if (props.isDisabled && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    return;
  }
  props.onKeyDown?.(event);
  const handlers = attrs.onKeydown;
  for (const handler of Array.isArray(handlers) ? handlers : [handlers]) {
    if (typeof handler === 'function' && handler !== props.onKeyDown) handler(event);
  }
}

// Callers may override label, tab order and role on enabled controls.
// Disabled controls own their role and aria-disabled, and Link owns the color.
function rootProps(): Record<string, unknown> {
  const {class: _class, style: callerStyle, to, tabIndex, onKeydown: _onKeydown, ...caller} = attrs;
  const root: Record<string, unknown> = {
    ...linkAttrs.value,
    ...resourceAttrs.value,
    ...(rendersCustomLink.value && to !== undefined ? {to} : {}),
    ...(tabIndex !== undefined ? {tabindex: tabIndex} : {}),
    ...caller,
    ...reflectedAttrs.value,
    onClick: handleClick,
    onKeydown: handleKeyDown,
    class: rootClass(),
  };
  if (props.isDisabled) {
    root.role = renderAsButton.value ? undefined : 'link';
    root['aria-disabled'] = true;
  }
  const style = normalizeStyle([props.xstyle, callerStyle as StyleValue, props.style]);
  if (style != null && Object.keys(style).length > 0) root.style = style;
  return root;
}

defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* ==========================================================================
   * 官方 Link.tsx styles（逐条翻译；最后一条覆盖前一条，与 StyleX last-wins 一致）
   * ========================================================================== */

  /* ---- styles.base --------------------------------------------------------- */
  .astryx-link {
    display: inline-flex;
    /* The root stops at its container, and the label below can shrink. */
    max-width: 100%;
    align-items: center;
    gap: var(--spacing-0-5);
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
    font-weight: inherit;
    text-decoration: none;
    cursor: pointer;
    transition-property: color, text-decoration;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    /* 官方 focusOutlineStyles.focusVisible 的 default 分支 */
    outline-width: 0;
    outline-style: none;
    outline-offset: 0;
  }
  @media (hover: hover) {
    .astryx-link:hover:where(:not(:disabled, [aria-disabled='true'])) {
      text-decoration: underline;
    }
  }
  .astryx-link:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* 官方 focusOutlineStyles.focusVisible 的 :focus-visible 分支 */
  .astryx-link:focus-visible {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }

  /* ---- styles.buttonReset（无 href 时按 <button> 渲染） -------------------- */
  .astryx-link--button {
    background-color: transparent;
    border-style: none;
    padding: 0;
    /* Browsers centre a button's text; a wrapped label lines up as an anchor's. */
    text-align: inherit;
    pointer-events: auto;
    position: relative;
  }

  /* 官方 Link 自身不画触摸命中带：Link.tsx 不引入 touchHitAreaStyles，SSR 类表
     无命中带原子类（byte-level 验证）。普查 oracle 里 link 部分的 content/inset/
     clip-path 来自 Lightbox 的 caption toggle——它经 xstyle 把
     touchHitAreaStyles.layer 加在自己的 Link 上（Lightbox.tsx L2584 附近），
     那是 Lightbox 的内部扩展，不属于 Link。 */

  /* ---- linkColorStyles（data-color 由 themeProps 反射） -------------------- */
  .astryx-link[data-color='primary'] {
    color: var(--color-text-primary);
  }
  .astryx-link[data-color='secondary'] {
    color: var(--color-text-secondary);
  }
  .astryx-link[data-color='disabled'] {
    color: var(--color-text-disabled);
  }
  .astryx-link[data-color='placeholder'] {
    color: var(--color-text-secondary);
  }
  .astryx-link[data-color='accent'] {
    color: var(--color-text-accent);
  }
  .astryx-link[data-color='inherit'] {
    color: inherit;
  }

  @media (hover: hover) {
    .astryx-link[data-color='primary']:hover:where(
        :not(:disabled, [aria-disabled='true'])
      ) {
      color: color-mix(in srgb, var(--color-text-primary), var(--color-tint-hover) 15%);
    }
    .astryx-link[data-color='secondary']:hover:where(
        :not(:disabled, [aria-disabled='true'])
      ) {
      color: color-mix(in srgb, var(--color-text-secondary), var(--color-tint-hover) 15%);
    }
    /* accent 读 --link-hover-color 回退：容器/主题可在祖先或链接上覆盖。 */
    .astryx-link[data-color='accent']:hover:where(
        :not(:disabled, [aria-disabled='true'])
      ) {
      color: var(--link-hover-color, color-mix(in srgb, var(--color-text-accent), var(--color-tint-hover) 15%));
    }
  }

  /* ---- interactionOverlayStyles.pressedBackgroundColor ---------------------
   * 官方从共享 utils 模块取用的按压绘制（`:active` mouse 臂 / 粗指针让位 /
   * data-astryx-press 的 image 层 / 释放动画）声明在 pressOverlay.css，
   * 由 index.ts 引入（animation-name 不进 .vue 以免 parity:css 误判多余属性）。 */

  /* ---- styles.hasUnderline / styles.standalone ----------------------------- */
  .astryx-link--underline {
    text-decoration: underline;
  }
  .astryx-link--standalone {
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
  }

  /* ---- styles.disabled ----------------------------------------------------- */
  .astryx-link--disabled {
    cursor: default;
    opacity: 0.5;
    pointer-events: none;
  }

  /* ---- styles.truncating --------------------------------------------------- */
  .astryx-link--truncating {
    min-width: 0;
  }

  /* ---- styles.inClampedText ------------------------------------------------
   * 被外层 clamp 的 Text 包住时，root 加入文本行盒；outline offset 为负，环在行盒内。
   * 用双类压过 :focus-visible 的 outline-offset（官方后应用）。 */
  .astryx-link.astryx-link--in-clamped-text {
    display: inline;
    outline-offset: calc(-1 * var(--focus-outline-width));
  }

  /* ---- styles.label（官方 xstyle 应用到内部 Text） ------------------------- */
  .astryx-link__label {
    min-width: 0;
  }

  /* ---- styles.externalIconInClampedText ------------------------------------
   * 图标由共享 Icon 组件渲染（官方 <Icon icon="externalLink" size="xsm" color="inherit" />）；
   * Icon 的尺寸/颜色声明属于 Icon 自己的 SFC，Link 只承载官方 Link 的 xstyle 覆盖。 */
  .astryx-link__external-icon--in-clamped-text {
    margin-inline-start: var(--spacing-0-5);
    vertical-align: middle;
  }

}
</style>
