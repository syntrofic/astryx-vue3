<template>
  <div ref="itemEl" v-bind="rootAttrs">
    <slot><ItemContent /></slot>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CommandPalette/CommandPaletteItem.tsx（229 行）

/**
 * @file CommandPaletteItem.vue
 * @input value（必填）、onSelect、isHighlighted、isSelected、isDisabled、
 *   children（默认插槽 / prop）、xstyle、className、style、id + 透传 attrs
 * @output 命令面板中的可选中行：`role="option"` + `aria-selected` +
 *   `aria-disabled` + `data-value` + 触摸按压属性；主题状态通过
 *   `data-highlighted` / `data-selected` / `data-disabled` 反射
 * @position 子组件；放在 CommandPaletteList / CommandPaletteGroup 内。
 *
 * 关键行为（逐条对齐官方）：
 * - 在 CommandPalette 内：扁平索引来自 context，`id` 用 combobox 的 item id
 *   （aria-activedescendant 指向它）；点击 = onSelect → 选中 + 关闭；
 * - 高亮滚动由 CommandPalette 的 useCombobox 统一负责（官方 #6077），条目
 *   自身**不**再 scrollIntoView（避免键盘滚动加倍、hover 也滚动）；
 * - 独立使用时条目自己按 isHighlighted 滚动，并跳过 isInline 预览的首次滚动；
 * - 禁用时点击处理器完全不挂载（官方 `onClick={isDisabled ? undefined : …}`），
 *   禁用项不参与 combobox 的方向键落点。
 */

import {
  computed,
  onMounted,
  ref,
  useAttrs,
  watch,
  type CSSProperties,
  defineComponent,
  type VNodeChild,
} from 'vue';
import {composeEventHandlers, usePressFeedback} from '../../composables';
import {cx, themeProps, toStyle} from '../../utils';
import {interactionOverlayStyles} from '../../utils/interactionOverlay';
import {
  useCommandPaletteContext,
  useCommandPaletteSurface,
} from './CommandPalette.context';
import type {CommandPaletteItemProps} from './CommandPalette.types';

defineOptions({name: 'CommandPaletteItem', inheritAttrs: false});

// Boolean props 缺失时必须保持 undefined（官方 controlled ?? ctx 的语义），
// 故 isHighlighted / isSelected 显式默认 undefined。
const props = withDefaults(defineProps<CommandPaletteItemProps>(), {
  isDisabled: false,
  isHighlighted: undefined,
  isSelected: undefined,
});

const attrs = useAttrs();

const ctx = useCommandPaletteContext();
const surface = useCommandPaletteSurface();
const isInlineDialog = computed(() => surface?.isInline === true);

const itemEl = ref<HTMLDivElement | null>(null);
defineExpose({el: itemEl});
const pressable = usePressFeedback();

const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);
const callerClick = computed(
  () => attrs.onClick as ((event: MouseEvent) => void) | undefined,
);
const restAttrs = computed(() => {
  const {class: _class, style: _style, onClick: _onClick, ...rest} = attrs as Record<
    string,
    unknown
  >;
  return rest;
});

/** 该条目在扁平可选列表中的索引（与 useCombobox 的索引式导航一致）。 */
const itemIndex = computed(() =>
  ctx ? ctx.selectableItems.findIndex(item => item.value === props.value) : -1,
);

const isHighlighted = computed(() => {
  if (props.isHighlighted !== undefined) return props.isHighlighted;
  if (!ctx) return false;
  return ctx.highlightedIndex === itemIndex.value && itemIndex.value >= 0;
});

const isSelected = computed(() => {
  if (props.isSelected !== undefined) return props.isSelected;
  if (!ctx) return false;
  return ctx.value === props.value;
});

/** 官方 `id={ctx && itemIndex >= 0 ? ctx.getItemId(itemIndex) : idProp}`。 */
const resolvedId = computed(() => {
  if (ctx && itemIndex.value >= 0) return ctx.getItemId(itemIndex.value);
  return props.id ?? (restAttrs.value.id as string | undefined);
});

/** 官方 `{children}` 的 Vue 投影：渲染位直出；字符串/数字/VNode/数组按 ReactNode 语义渲染。 */
const ItemContent = defineComponent({
  setup: () => () => props.children as VNodeChild,
});

// ---- 独立使用时的高亮滚动（官方 useEffect；面板内交给 useCombobox） ----
let didMount = false;

/** 官方 effect 的挂载首跑：独立使用且非内联预览时，初始高亮也滚动到可视区。 */
onMounted(() => {
  if (ctx) return;
  if (isInlineDialog.value) return;
  didMount = true;
  if (isHighlighted.value && itemEl.value) {
    itemEl.value.scrollIntoView?.({block: 'nearest'});
  }
});

watch(
  isHighlighted,
  highlighted => {
    if (ctx) return;
    // 内联对话框是文档/showcase 预览：picker 模式挂载即高亮选中项时，
    // 不要滚动周围页面；保持用户导航后的 scroll-into-view。
    const shouldSkipInitialInlineScroll = isInlineDialog.value && !didMount;
    didMount = true;
    if (shouldSkipInitialInlineScroll) return;
    if (highlighted && itemEl.value) {
      itemEl.value.scrollIntoView?.({block: 'nearest'});
    }
  },
  {flush: 'post'},
);

// ---- 点击：onSelect → 选中 + 关闭（官方 composeEventHandlers） ----
function handleClick(): void {
  props.onSelect?.(props.value);
  if (ctx) {
    ctx.selectItem(props.value);
    ctx.onClose();
  }
}

const clickHandler = computed(() =>
  props.isDisabled ? undefined : composeEventHandlers(callerClick.value, handleClick),
);

const rootAttrs = computed<Record<string, unknown>>(() => {
  const theme = themeProps('command-palette-item', {
    highlighted: isHighlighted.value ? 'highlighted' : null,
    selected: isSelected.value ? 'selected' : null,
    disabled: props.isDisabled ? 'disabled' : null,
  });
  return {
    ...restAttrs.value,
    id: resolvedId.value,
    role: 'option',
    'aria-selected': isSelected.value ? 'true' : 'false',
    'aria-disabled': props.isDisabled ? 'true' : undefined,
    'data-value': props.value,
    ...pressable,
    onClick: clickHandler.value,
    ...theme,
    class: cx(
      theme.class,
      // 官方 `!isDisabled && interactionOverlayStyles.backgroundColor`。
      !props.isDisabled && interactionOverlayStyles.backgroundColor,
      props.className,
      callerClass.value,
    ),
    style: toStyle(props.xstyle, props.style, callerStyle.value),
  };
});
</script>

<style>
@layer astryx-base {
  /* 官方 styles.item（逐条翻译） */
  .astryx-command-palette-item {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    width: 100%;
    padding-inline: var(--spacing-3);
    padding-block: var(--spacing-2);
    border-radius: var(--radius-inner);
    font-family: var(--font-family-body);
    font-size: var(--text-label-size);
    line-height: var(--text-label-leading);
    color: var(--color-text-primary);
    background-color: transparent;
    border-width: 0;
    border-style: none;
    cursor: pointer;
    text-align: start;
    outline: none;
    user-select: none;
  }

  /* 官方 cursor 的 ':is(:disabled,[aria-disabled="true"])' 分支 */
  .astryx-command-palette-item:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }

  /* 官方 styles.itemHighlighted */
  .astryx-command-palette-item[data-highlighted='highlighted'] {
    background-color: var(--color-overlay-hover);
  }

  /* 官方 styles.itemSelected（后于 highlighted 声明，保持覆盖顺序） */
  .astryx-command-palette-item[data-selected='selected'] {
    background-color: var(--color-accent-muted);
  }

  /* 官方 styles.itemDisabled */
  .astryx-command-palette-item[data-disabled='disabled'] {
    opacity: 0.5;
    cursor: default;
  }
}
</style>
