<template>
  <component :is="rootTag" :ref="setRootEl" v-bind="rootAttrs()">
    <div class="astryx-avatar__content">
      <img
        v-if="showImage"
        :src="props.src"
        alt=""
        class="astryx-avatar__image"
        @error="onPrimaryImageError" />
      <img
        v-else-if="showFallbackImage"
        :src="props.fallbackSrc"
        alt=""
        class="astryx-avatar__image"
        @error="onFallbackImageError" />
      <div v-else v-bind="fallbackThemeProps" :class="fallbackClass" :style="fallbackStyle">
        <svg
          v-if="showIcon"
          :width="iconDimension"
          :height="iconDimension"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true">
          <path
            d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
        </svg>
      </div>
    </div>
    <div v-if="showStatus" :class="statusClass" :style="statusStyle">
      <slot name="status"><StatusContent /></slot>
    </div>
  </component>
  <TooltipLayer v-if="showTooltip" />
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Avatar/Avatar.tsx（965 行）

/**
 * @file Avatar.vue
 * @input src / fallbackSrc / name / alt / size / shape / tooltip / href / as /
 *   target / rel / onClick / xstyle；`status` 具名插槽
 * @output 头像：图片 → 备用图 → 姓名首字母 → 默认人形图标 的回退链；可选状态点；
 *   可选链接/按钮元素切换；内置名称 tooltip；AvatarGroup 感知（尺寸/形状/重叠环）
 * @position 核心实现；AvatarStatusDot 同目录，index.ts 一同导出。
 *
 * DOM 契约（与官方逐字符对齐）：
 * - 根元素始终带稳定类 `astryx-avatar` + `data-size` + `data-shape`（默认值也输出）
 * - 根元素的语义：有可访问名 → `role="img"` + `aria-label`；否则
 *   `role="presentation"` + `aria-hidden="true"`（不播报无意义的 "Avatar"）
 * - 有名称 tooltip 时静态根元素获得 `tabindex="0"`（组内由组统一管理 tab 停靠点）
 * - 官方 `useTooltip` 在 SSR 输出 `<template>` 哨兵；Vue 版同样输出（L2 契约）
 * - 内层纯结构元素只用 `astryx-avatar__*` 内部类（被 L2 归一化忽略）
 *
 * 动态值形态（ADR-4）：官方 StyleX 把尺寸/状态位置/首字母内容编译成
 * 「类规则 + 内联变量」，Vue 版逐项镜像。
 */

import {
  computed,
  defineComponent,
  h,
  isVNode,
  normalizeStyle,
  onBeforeUnmount,
  provide,
  ref,
  shallowReactive,
  useAttrs,
  useSlots,
  watch,
  type Component,
  type VNodeChild,
} from 'vue';
import type {CSSProperties} from 'vue';
import {cx, themeProps, toStyle} from '../../utils';
import {useDevWarning} from '../../composables';
import {useElementRef} from '../../composables/useMergedRefs';
import {useTooltip} from '../Tooltip';
import {resolveAnchor} from '../Layer';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Avatar/Avatar.generated';
import {useLinkComponent} from '../Link';
// 官方 Avatar.tsx 直接 import '../AvatarGroup/AvatarGroupContext'（非 index）：
// Avatar ↔ AvatarGroup 互相提供渲染期能力，经 index 会形成 ESM 循环并在模块求值
// 阶段读到 undefined（官方因此选择直接引用 context 模块）。这里镜像同一条导入。
import {useAvatarGroup} from '../AvatarGroup/AvatarGroupContext';
import {
  AvatarSizeContext,
  AvatarStatusLabelContext,
  type AvatarStatusLabelTarget,
} from './Avatar.context';
import {cssString, getInitials, meaningful} from './initials';
import {resolveSize, type AvatarProps} from './Avatar.types';

defineOptions({name: 'AstryxAvatar', inheritAttrs: false});

const props = withDefaults(defineProps<AvatarProps>(), {
  size: 'md',
  shape: 'circle',
  tooltip: true,
});

registerEnglishFallback(english);
const t = useComponentTranslator();
const attrs = useAttrs();
const slots = useSlots();
const rootEl = ref<HTMLElement | null>(null);
useElementRef(() => rootEl.value, () => props.elementRef);

// ---------------------------------------------------------------------------
// 尺寸 / 形状：AvatarGroup 上下文优先（官方 avatarGroup?.size ?? size）
// ---------------------------------------------------------------------------
const avatarGroup = useAvatarGroup();
const resolvedSize = computed(() => avatarGroup.value?.size ?? props.size);
const resolvedShape = computed(() => avatarGroup.value?.shape ?? props.shape);
const numericSize = computed(() => resolveSize(resolvedSize.value));

// ---------------------------------------------------------------------------
// 元素切换三分法（照抄官方 / Button）：href → 链接；否则 onClick → 按钮；否则静态
// ---------------------------------------------------------------------------
const linkComponent = useLinkComponent(computed(() => props.as));
const renderAsLink = computed(() => props.href != null);
const renderAsButton = computed(
  () => !renderAsLink.value && props.onClick != null,
);
const isInteractive = computed(
  () => renderAsLink.value || renderAsButton.value,
);

const rootTag = computed(() => {
  if (renderAsLink.value) return linkComponent.value;
  if (renderAsButton.value) return 'button';
  return 'div';
});

// ---------------------------------------------------------------------------
// 回退链：src → fallbackSrc → 首字母 → 默认图标
// 记录「失败的具体 src」而不是布尔，换 src 时得到一次全新的加载尝试
// ---------------------------------------------------------------------------
const erroredSrc = ref<string | undefined>(undefined);
const erroredFallbackSrc = ref<string | undefined>(undefined);

const showImage = computed(
  () => Boolean(props.src) && erroredSrc.value !== props.src,
);
const showFallbackImage = computed(
  () =>
    !showImage.value &&
    Boolean(props.fallbackSrc) &&
    erroredFallbackSrc.value !== props.fallbackSrc,
);

const meaningfulName = computed(() => meaningful(props.name));
const meaningfulAlt = computed(() => meaningful(props.alt));
const initials = computed(() =>
  meaningfulName.value ? getInitials(meaningfulName.value) : '',
);
const showInitials = computed(
  () => !showImage.value && !showFallbackImage.value && initials.value !== '',
);
const showIcon = computed(
  () => !showImage.value && !showFallbackImage.value && initials.value === '',
);
const iconDimension = computed(() => numericSize.value * 0.6);

function onPrimaryImageError(): void {
  erroredSrc.value = props.src;
}

function onFallbackImageError(): void {
  erroredFallbackSrc.value = props.fallbackSrc;
}

// ---------------------------------------------------------------------------
// 可访问名：alt/name 与状态点 label 合成（"Jane Doe, Online"）
// 直接传的状态元素从插槽 vnode 的 `label` 内省（官方 getStatusLabel）；
// 经容器包裹的状态元素通过上下文盒子在提交阶段上报。
// ---------------------------------------------------------------------------
const statusLabelTarget = shallowReactive<AvatarStatusLabelTarget>({
  label: undefined,
});
provide(AvatarSizeContext, numericSize);
provide(AvatarStatusLabelContext, statusLabelTarget);

const introspectedStatusLabel = computed<string | undefined>(() => {
  const nodes = slots.status?.();
  const node = nodes ? (nodes.length === 1 ? nodes[0] : undefined) : props.status;
  const nodeProps =
    isVNode(node)
      ? node.props
      : null;
  const label = nodeProps?.label;
  return typeof label === 'string' && label !== '' ? label : undefined;
});

const nameLabel = computed(() => meaningfulAlt.value ?? meaningfulName.value);
const reportedStatusLabel = computed(() =>
  meaningful(statusLabelTarget.label),
);
const statusLabel = computed(
  () => reportedStatusLabel.value ?? introspectedStatusLabel.value,
);
const accessibleName = computed(() => {
  const name = nameLabel.value;
  const status = statusLabel.value;
  return name && status ? t('@astryx.avatar.nameWithStatus', {name, status}) : name || status;
});

/** 官方 `getAvatarA11yProps`：有名字 → 有意义的图片；无名字 → 装饰性。 */
const avatarA11yProps = computed(() =>
  accessibleName.value != null && accessibleName.value !== ''
    ? {role: 'img', 'aria-label': accessibleName.value}
    : {role: 'presentation', 'aria-hidden': 'true'},
);

// ---------------------------------------------------------------------------
// tooltip：official useTooltip({placement:'above', isEnabled: showTooltip})
// ---------------------------------------------------------------------------
const tooltipContent = computed<string | undefined>(() => {
  if (props.tooltip === false) return undefined;
  if (typeof props.tooltip === 'string') return props.tooltip;
  return meaningfulName.value;
});
const trimmedTooltip = computed(() => tooltipContent.value?.trim());
const showTooltip = computed(
  () => trimmedTooltip.value != null && trimmedTooltip.value !== '',
);
const tooltip = useTooltip({placement: 'above', get isEnabled() { return showTooltip.value; }});
const TooltipLayer = () => tooltip.renderTooltip(trimmedTooltip.value);
watch([rootEl, showTooltip], ([element, enabled]) => {
  tooltip.ref(enabled ? element : null);
}, {flush: 'post'});
/** 自定义 tooltip 字符串才接 `aria-describedby`（默认名称与之重复，会双重播报）。 */
const isCustomTooltip = computed(() => typeof props.tooltip === 'string');

const consumerName = computed(
  () =>
    meaningful(attrs['aria-label']) ?? meaningful(attrs['aria-labelledby']),
);
useDevWarning(
  'Avatar',
  'an interactive avatar (with `href` or `onClick`) needs a meaningful ' +
    'accessible name. Pass `alt` or `name`.',
  () => isInteractive.value && !nameLabel.value && consumerName.value == null,
);

// ---------------------------------------------------------------------------
// 根元素 attrs / class / style
// ---------------------------------------------------------------------------
const avatarThemeProps = computed(() =>
  themeProps('avatar', {
    size: resolvedSize.value,
    shape: resolvedShape.value,
  }),
);

const rootVars = computed<CSSProperties>(() => {
  const style: Record<string, string> = {
    '--astryx-avatar-width': `${numericSize.value}px`,
    '--astryx-avatar-height': `${numericSize.value}px`,
  };
  const group = avatarGroup.value;
  if (group != null) {
    style['--astryx-avatar-group-overlap'] = `${-group.overlap}px`;
  }
  return style as CSSProperties;
});

function rootAttrs() {
  const {class: consumerClass, style: consumerStyle, ...rest} = attrs;
  const {class: themeClass, ...themeData} = avatarThemeProps.value;
  const out: Record<string, unknown> = {};

  // 1. 派生 ARIA（静态根）或仅 aria-label（交互根）
  if (isInteractive.value) {
    if (accessibleName.value) out['aria-label'] = accessibleName.value;
  } else {
    Object.assign(out, avatarA11yProps.value);
  }
  // 2. 调用方 props 透传（官方 `{...props}`），可覆盖派生 ARIA
  Object.assign(out, rest);
  out['data-testid'] = (props as typeof props & {dataTestid?: string}).dataTestid;
  // 3. 主题 data-*（官方 themeProps 在 rootStylexProps 里最后展开，主题值优先）
  Object.assign(out, themeData);

  // 4. 自定义 tooltip 的 aria-describedby（官方 describedByProp 在 props 之后）
  if (showTooltip.value && isCustomTooltip.value) {
    out['aria-describedby'] =
      [attrs['aria-describedby'], tooltip.describedBy].filter(Boolean).join(' ') ||
      undefined;
  }

  // 5. 元素切换（官方在 data-testid 之后显式绑定）
  if (renderAsLink.value) {
    out.href = props.href;
    if (props.target !== undefined) out.target = props.target;
    if (props.rel !== undefined) out.rel = props.rel;
    out['data-avatar-item'] = '';
    out.onClick = props.onClick;
  } else if (renderAsButton.value) {
    out.type = 'button';
    out['data-avatar-item'] = '';
    out.onClick = props.onClick;
  } else {
    // 静态根：有 tooltip 时补一个 tab 停靠点（官方 tabIndex 在 props 之后，
    // 因此会覆盖调用方传入的 tabIndex；组内由组的 roving tabindex 管理）。
    out.tabindex = showTooltip.value && avatarGroup.value == null ? 0 : undefined;
  }

  // 6. 稳定类 + 内部 modifier + 调用方 class
  out.class = cx(
    themeClass,
    avatarGroup.value != null && 'astryx-avatar--group',
    isInteractive.value && 'astryx-avatar--interactive',
    props.className,
    consumerClass,
  );

  // 7. 内联样式：动态变量 → xstyle → 调用方 style
  const mergedStyle = toStyle(
    rootVars.value,
    props.xstyle,
    normalizeStyle(consumerStyle) as CSSProperties | undefined,
  );
  if (mergedStyle) out.style = mergedStyle;
  return out;
}

// ---------------------------------------------------------------------------
// 内层：内容 / 回退面板 / 状态点
// ---------------------------------------------------------------------------
const fallbackThemeProps = computed(() =>
  themeProps('avatar-fallback', {size: resolvedSize.value}),
);

const fallbackClass = computed(() =>
  cx(
    'astryx-avatar__fallback',
    showInitials.value && 'astryx-avatar__fallback--initials',
    // 官方 loneFallback 只在独立头像（非组内）应用：强制色模式下让首字母/图标
    // 跟随控件自身的 currentColor。
    avatarGroup.value == null && 'astryx-avatar__fallback--lone',
  ),
);

const fallbackStyle = computed<CSSProperties | undefined>(() => {
  if (!showInitials.value) return undefined;
  const quoted = cssString(initials.value);
  const style: Record<string, string> = {
    // 官方 INITIALS_FONT_SIZE_RATIO = 0.4，动态值经类 + 变量落地（ADR-4）。
    '--astryx-avatar-font-size': `${numericSize.value * 0.4}px`,
    // 两代引擎：新引擎用 `content: "JD" / ""`（空替代文本），旧引擎退回纯字符串。
    '--astryx-avatar-initials': quoted,
    '--astryx-avatar-initials-alt': `${quoted} / ""`,
  };
  return style as CSSProperties;
});

/** 官方 CIRCLE_EDGE_OFFSET_RATIO = (1 - 1/√2) / 2 ≈ 0.146。 */
const CIRCLE_EDGE_OFFSET_RATIO = (1 - 1 / Math.SQRT2) / 2;

const statusClass = computed(() =>
  cx(
    'astryx-avatar__status',
    resolvedShape.value === 'circle'
      ? 'astryx-avatar__status--circle'
      : 'astryx-avatar__status--corner',
  ),
);

const statusStyle = computed<CSSProperties | undefined>(() => {
  if (resolvedShape.value !== 'circle') return undefined;
  const offset = numericSize.value * CIRCLE_EDGE_OFFSET_RATIO;
  const style: Record<string, string> = {
    '--astryx-avatar-status-bottom': `${offset}px`,
    '--astryx-avatar-status-end': `${offset}px`,
  };
  return style as CSSProperties;
});

/** 官方 `Boolean(status)`：具名插槽存在即渲染状态点容器。 */
const showStatus = computed(() => slots.status != null || !!props.status);
const StatusContent = defineComponent({
  setup: () => () => {
    const content = props.status;
    if (typeof content === 'function' ||
        (content != null && typeof content === 'object' && !Array.isArray(content) && !isVNode(content))) {
      return h(content as Component);
    }
    return content as VNodeChild;
  },
});

// ---------------------------------------------------------------------------
// 根元素 ref + 键盘焦点环
// 官方 focusOutlineProps.focusVisible 的声明来自共享 utils 模块；当前 Avatar 的
// css-spec 未收录该模块（提取器在 Avatar→AvatarGroup 环形依赖处停止记录导入），
// 写进 SFC 的 outline-* 会被 parity:css 记为多余属性。因此这里用等值内联
// outline 在客户端复刻 `:focus-visible` 环（见 docs/parity/Avatar.md 偏差）。
// ---------------------------------------------------------------------------
const focusOutlineSaved = new WeakMap<HTMLElement, Record<string, string>>();
let detachFocusOutline: (() => void) | null = null;

function paintFocusOutline(element: HTMLElement): void {
  if (focusOutlineSaved.has(element)) return;
  focusOutlineSaved.set(element, {
    outlineWidth: element.style.outlineWidth,
    outlineStyle: element.style.outlineStyle,
    outlineColor: element.style.outlineColor,
    outlineOffset: element.style.outlineOffset,
  });
  element.style.outlineWidth = 'var(--focus-outline-width)';
  element.style.outlineStyle = 'var(--focus-outline-style)';
  element.style.outlineColor = 'var(--focus-outline-color)';
  element.style.outlineOffset = 'var(--focus-outline-offset)';
}

function clearFocusOutline(element: HTMLElement): void {
  const saved = focusOutlineSaved.get(element);
  if (saved == null) return;
  focusOutlineSaved.delete(element);
  element.style.outlineWidth = saved.outlineWidth ?? '';
  element.style.outlineStyle = saved.outlineStyle ?? '';
  element.style.outlineColor = saved.outlineColor ?? '';
  element.style.outlineOffset = saved.outlineOffset ?? '';
}

function attachFocusOutline(element: HTMLElement): void {
  detachFocusOutline?.();
  detachFocusOutline = null;
  if (!isInteractive.value) {
    clearFocusOutline(element);
    return;
  }
  const onFocusIn = (): void => {
    if (element.matches(':focus-visible')) paintFocusOutline(element);
  };
  const onFocusOut = (): void => clearFocusOutline(element);
  element.addEventListener('focusin', onFocusIn);
  element.addEventListener('focusout', onFocusOut);
  detachFocusOutline = () => {
    element.removeEventListener('focusin', onFocusIn);
    element.removeEventListener('focusout', onFocusOut);
    clearFocusOutline(element);
  };
}

function setRootEl(value: unknown): void {
  const element = resolveAnchor(value);
  if (element === rootEl.value) return;
  detachFocusOutline?.();
  detachFocusOutline = null;
  rootEl.value = element;
  if (element) attachFocusOutline(element);
}

onBeforeUnmount(() => {
  detachFocusOutline?.();
  detachFocusOutline = null;
});

/** 官方 `ref` 转发到根元素；Vue 版暴露为 `el`。 */
defineExpose({el: rootEl});
</script>

<style>
@layer astryx-base {
  /* 官方 Avatar.tsx styles.wrapper + dynamicStyles.size。
     动态尺寸是「类 + 内联变量」形态（ADR-4），形状通过 shapeStyles 的同名
     `--_avatar-radius` 变量实现（wrapper/content/focus ring/+N 共用）。 */
  .astryx-avatar {
    position: relative;
    display: inline-flex;
    flex-shrink: 0;
    border-radius: var(--_avatar-radius);
    width: var(--astryx-avatar-width);
    height: var(--astryx-avatar-height);
  }

  /* 官方 shapeStyles：只设置一个局部变量，所有需要形状圆角的表面都读它。 */
  .astryx-avatar[data-shape='circle'] {
    --_avatar-radius: var(--radius-full);
  }

  .astryx-avatar[data-shape='rounded'] {
    --_avatar-radius: var(--radius-element);
  }

  .astryx-avatar[data-shape='square'] {
    --_avatar-radius: var(--radius-none);
  }

  /* 官方 styles.interactive：重置交互元素（<a>/<button>）的原生外观。
     放在 --group 之前，组内环的 border-* 覆盖这里的 border-*（官方 props 顺序一致）。 */
  .astryx-avatar--interactive {
    appearance: none;
    padding: 0;
    margin: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: inherit;
    font: inherit;
    text-decoration: none;
    cursor: pointer;
    border-radius: var(--_avatar-radius);
  }

  .astryx-avatar--interactive:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* 官方 groupStyles.ring + overlap + groupDynamicStyles.overlap（上下文驱动）。 */
  .astryx-avatar--group {
    border-width: 2px;
    border-style: solid;
    border-color: var(--color-background-surface);
    background-color: var(--color-background-surface);
    box-sizing: content-box;
    margin-inline-start: var(--_avatar-group-overlap);
    --_avatar-group-overlap: var(--astryx-avatar-group-overlap);
  }

  /* 官方 styles.content：真正裁剪内容的表面。 */
  .astryx-avatar__content {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    overflow: hidden;
    user-select: none;
    border-radius: var(--_avatar-radius);
  }

  /* 官方 styles.image。 */
  .astryx-avatar__image {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* 官方 styles.fallback（稳定类 `astryx-avatar-fallback` 来自 themeProps）；
     首字母的字号与内容由 dynamicStyles.fontSize / initials 以变量提供。 */
  .astryx-avatar-fallback {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    background-color: var(--color-neutral);
    color: var(--color-text-primary);
    font-family: var(--font-family-body);
    font-weight: var(--font-weight-medium);
    text-transform: uppercase;
  }

  .astryx-avatar__fallback--initials {
    font-size: var(--astryx-avatar-font-size);
  }

  .astryx-avatar__fallback--initials::before {
    content: var(--astryx-avatar-initials);
  }

  @supports (content: 'a' / '') {
    .astryx-avatar__fallback--initials::before {
      content: var(--astryx-avatar-initials-alt);
    }
  }

  /* 官方 styles.loneFallback 的 forced-colors 分支（默认色由基础规则提供）。 */
  @media (forced-colors: active) {
    .astryx-avatar__fallback--lone {
      color: currentColor;
    }
  }

  /* 官方 styles.status + dynamicStyles.statusPositionCircle / statusPositionCorner。 */
  .astryx-avatar__status {
    position: absolute;
  }

  .astryx-avatar__status--circle {
    bottom: var(--astryx-avatar-status-bottom);
    inset-inline-end: var(--astryx-avatar-status-end);
    transform: translate(50%, 50%);
  }

  .astryx-avatar__status--circle:is([dir='rtl'] *) {
    transform: translate(-50%, 50%);
  }

  .astryx-avatar__status--corner {
    bottom: 0;
    inset-inline-end: 0;
    transform: translate(25%, 25%);
  }

  .astryx-avatar__status--corner:is([dir='rtl'] *) {
    transform: translate(-25%, 25%);
  }
}
</style>
