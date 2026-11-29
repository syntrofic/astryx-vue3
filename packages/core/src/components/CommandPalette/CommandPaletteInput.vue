<template>
  <div v-bind="wrapperTheme" :class="wrapperClass" :style="wrapperStyle">
    <span class="astryx-command-palette-input__icon">
      <Icon icon="search" size="sm" color="inherit" />
    </span>
    <input
      ref="inputEl"
      v-bind="inputAttrs"
      type="text"
      enterkeyhint="search"
      autocorrect="off"
      :role="role"
      :aria-expanded="ariaExpanded"
      :aria-autocomplete="ariaAutocomplete"
      :aria-controls="ariaControls"
      :aria-activedescendant="ariaActivedescendant"
      :aria-label="accessibleLabel"
      :placeholder="placeholder"
      :data-autofocus="effectiveAutoFocus || undefined"
      :class="inputClass"
      @input="handleInput"
      @keydown="handleKeyDown"
      @focus="handleFocus"
      @blur="handleBlur" />
    <span v-if="hasEnd" class="astryx-command-palette-input__end">
      <span
        v-if="ctx?.isBusy"
        class="astryx-command-palette-input__icon astryx-command-palette-input__spinner">
        <Spinner size="sm" aria-hidden="true" />
      </span>
      <slot v-if="hasEndSlot" name="endContent" />
      <EndContentNode v-else-if="hasEndContent" />
    </span>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/CommandPalette/CommandPaletteInput.tsx（385 行）

/**
 * @file CommandPaletteInput.vue
 * @input value / onValueChange / placeholder / label / hasAutoFocus /
 *   endContent / onChange / onKeyDown / onFocus / onBlur / xstyle /
 *   className / style + 透传 attrs（其余原生产属性落到 `<input>`）
 * @output 命令面板搜索输入：稳定类 `.astryx-command-palette-input` 包裹
 *   search 图标 + `<input role=combobox>` + 忙碌 Spinner / 尾部内容
 * @position 子组件；CommandPalette 默认输入框。
 *
 * 关键行为（逐条对齐官方）：
 * - 在 CommandPalette 内：`value` 读 context.search、`onValueChange` 写
 *   context.setSearch；`role=combobox`、`aria-autocomplete=list`、
 *   `aria-controls` / `aria-activedescendant` 只在存在可选中结果（listbox 存在）
 *   时输出；`aria-expanded` 恒为布尔值；
 * - 独立使用时：默认 `role=searchbox`；调用方自带 popup 语义（role=combobox /
 *   aria-expanded / aria-autocomplete / aria-controls / aria-owns /
 *   aria-activedescendant / aria-haspopup）时降级为 combobox 语义并把调用方
 *   的值原样传出；
 * - 自动聚焦：`hasAutoFocus` 且**不在** isInline 预览时，挂载后一帧 focus；
 * - IME：`onKeyDown` 调用方处理器之后，组合输入期间不把按键交给 combobox；
 * - 忙碌开始播报一次（settle 由 CommandPalette 在结果播报前调用，见
 *   useBusyAnnouncement.ts）。
 *
 * 偏差（见 docs/parity/CommandPaletteInput.md）：
 * - 焦点环按交互模态收窄（官方 useInteractionModalityTracking 完整版只跟踪
 *   键盘/指针；Vue 版等价最小实现）；
 * - 忙碌播报未走模态内 live region（官方 AST-086 FR14）。
 */

import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useSlots,
  type CSSProperties,
  defineComponent,
  type VNodeChild,
} from 'vue';
import {useAnnounce, isImeKeyEvent, useMobileKeyboard} from '../../composables';
import {Icon} from '../Icon';
import {Spinner} from '../Spinner';
import {cx, themeProps, toStyle} from '../../utils';
import {
  useBusyStartSettle,
  useCommandPaletteContext,
  useCommandPaletteSurface,
} from './CommandPalette.context';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/CommandPalette/CommandPaletteInput.generated';
import {useInteractionModalityTracking} from './interactionModality';
import {useBusyAnnouncement} from './useBusyAnnouncement';
import type {CommandPaletteInputProps} from './CommandPalette.types';

registerEnglishFallback(english);

defineOptions({name: 'CommandPaletteInput', inheritAttrs: false});

const t = useComponentTranslator();

const props = withDefaults(defineProps<CommandPaletteInputProps>(), {
  hasAutoFocus: true,
});

const emit = defineEmits<{
  'update:value': [value: string];
  valueChange: [value: string];
}>();

const attrs = useAttrs();
const slots = useSlots();
const ctx = useCommandPaletteContext();
const surface = useCommandPaletteSurface();
const registerSettle = useBusyStartSettle();

const inputEl = ref<HTMLInputElement | null>(null);
defineExpose({el: inputEl});
useMobileKeyboard(inputEl);

// ---- 焦点多模态跟踪（官方 useInteractionModalityTracking 最小实现） ----
const {readModality} = useInteractionModalityTracking();
const isKeyboardFocus = ref(false);

// ---- 忙碌播报（装饰性 Spinner；控件自己播报 busy start） ----
const announce = useAnnounce();
const isBusy = computed(() => ctx?.isBusy === true);
const settleBusyAnnouncement = useBusyAnnouncement(
  () => isBusy.value,
  () => t('@astryx.commandPalette.loading'),
  announce,
);
if (registerSettle != null) {
  registerSettle(settleBusyAnnouncement);
  onBeforeUnmount(() => registerSettle(null));
}

// ---- 值 / 上下文 ----
const isControlled = computed(() => props.value !== undefined || ctx != null);

const internalValue = ref('');
const displayValue = computed(() => {
  if (props.value !== undefined) return props.value;
  if (ctx != null) return ctx.search;
  return internalValue.value;
});
/** 未受控时不绑定 value（React 的 value={undefined}，SSR 不输出 value 属性）。 */
const valueAttrs = computed(() =>
  isControlled.value ? {value: displayValue.value} : {},
);

const placeholder = computed(
  () => props.placeholder ?? t('@astryx.commandPalette.input.placeholder'),
);

/** 官方 `handleValueChange = onValueChange ?? ctx?.setSearch`。 */
const handleValueChange = computed(
  () => props.onValueChange ?? ctx?.setSearch,
);

// ---- popup 语义（独立使用时的调用方所有权判定，逐条照抄官方） ----
const hasOwn = (key: string): boolean =>
  Object.prototype.hasOwnProperty.call(attrs, key);

/** 在 CommandPalette 内只有存在可选结果时才暴露 listbox（与 List 一致）。 */
const hasListbox = computed(() =>
  ctx ? ctx.selectableItems.length > 0 : true,
);

const callerDeclaresPopup = computed(
  () =>
    hasOwn('aria-haspopup') &&
    attrs['aria-haspopup'] !== false &&
    attrs['aria-haspopup'] !== 'false',
);

const callerOwnsPopup = computed(
  () =>
    ctx == null &&
    (attrs.role === 'combobox' ||
      hasOwn('aria-expanded') ||
      hasOwn('aria-autocomplete') ||
      hasOwn('aria-controls') ||
      hasOwn('aria-owns') ||
      hasOwn('aria-activedescendant') ||
      callerDeclaresPopup.value),
);

const role = computed<string | undefined>(() => {
  if (ctx != null) return 'combobox';
  if (hasOwn('role')) return attrs.role as string | undefined;
  return callerOwnsPopup.value ? 'combobox' : 'searchbox';
});

type Booleanish = boolean | 'true' | 'false';
const ariaExpanded = computed<Booleanish | undefined>(() => {
  if (ctx != null) return ctx.isOpen && hasListbox.value;
  if (hasOwn('aria-expanded')) {
    return attrs['aria-expanded'] as Booleanish | undefined;
  }
  return callerOwnsPopup.value || undefined;
});

type AutocompleteToken = 'none' | 'both' | 'inline' | 'list';
const ariaAutocomplete = computed<AutocompleteToken | undefined>(() => {
  if (ctx != null) return 'list';
  if (hasOwn('aria-autocomplete')) {
    return attrs['aria-autocomplete'] as AutocompleteToken | undefined;
  }
  return callerOwnsPopup.value ? 'list' : undefined;
});

const ariaControls = computed<string | undefined>(() => {
  if (ctx != null) return hasListbox.value ? ctx.listId : undefined;
  return attrs['aria-controls'] as string | undefined;
});

const ariaActivedescendant = computed<string | undefined>(() => {
  if (ctx != null) {
    const index = ctx.highlightedIndex;
    return hasListbox.value && index >= 0 && index < ctx.selectableItems.length
      ? ctx.getItemId(index)
      : undefined;
  }
  return attrs['aria-activedescendant'] as string | undefined;
});

/** 占位文案永远不是字段名（AST-056 AR2）。 */
const accessibleLabel = computed<string | undefined>(() => {
  const callerLabel = attrs['aria-label'];
  if (typeof callerLabel === 'string') return callerLabel;
  return props.label ?? t('@astryx.commandPalette.input.label');
});

// ---- 自动聚焦（内联预览不抢页面焦点） ----
const effectiveAutoFocus = computed(
  () => props.hasAutoFocus && surface?.isInline !== true,
);

/** 官方 `isRenderable(endContent)`。 */
function isRenderable(node: unknown): boolean {
  return node != null && typeof node !== 'boolean' && node !== '';
}

/** 官方 `{endContent}` 的 Vue 投影：渲染位直出。 */
const EndContentNode = defineComponent({
  setup: () => () => props.endContent as VNodeChild,
});

const hasEndSlot = computed(() => slots.endContent != null);
const hasEndContent = computed(
  () => hasEndSlot.value || isRenderable(props.endContent),
);
const hasEnd = computed(() => isBusy.value || hasEndContent.value);

onMounted(() => {
  if (!effectiveAutoFocus.value) return;
  if (typeof requestAnimationFrame !== 'function') {
    inputEl.value?.focus();
    return;
  }
  requestAnimationFrame(() => {
    if (inputEl.value?.isConnected) inputEl.value.focus();
  });
});

// ---- 事件 ----
function handleFocus(event: FocusEvent): void {
  isKeyboardFocus.value = readModality() === 'keyboard';
  props.onFocus?.(event);
}

function handleBlur(event: FocusEvent): void {
  isKeyboardFocus.value = false;
  props.onBlur?.(event);
}

function handleInput(event: Event): void {
  const next = (event.target as HTMLInputElement | null)?.value ?? '';
  const change = handleValueChange.value;
  if (change != null) {
    change(next);
  } else {
    internalValue.value = next;
    emit('update:value', next);
    emit('valueChange', next);
  }
  props.onChange?.(event);
}

function handleKeyDown(event: KeyboardEvent): void {
  props.onKeyDown?.(event);
  if (event.defaultPrevented) return;
  // 组合输入期间的 Enter/Escape/方向键归输入法所有。
  if (isImeKeyEvent(event)) return;
  ctx?.onKeyDown(event);
}

// ---- 样式合并 ----
const callerClass = computed(() => attrs.class as string | undefined);
const callerStyle = computed(() => attrs.style as CSSProperties | undefined);

/** 落到 `<input>` 的透传 attrs：剥掉包裹元素 class/style 与已显式接管的语义属性。 */
const forwardedAttrs = computed(() => {
  const {
    class: _class,
    style: _style,
    role: _role,
    'aria-expanded': _expanded,
    'aria-autocomplete': _autocomplete,
    'aria-controls': _controls,
    'aria-activedescendant': _activedescendant,
    'aria-label': _label,
    ...rest
  } = attrs as Record<string, unknown>;
  return rest;
});

/** 透传 attrs +（受控时）value 合并成 `<input>` 的最终绑定。 */
const inputAttrs = computed(() => ({
  ...forwardedAttrs.value,
  ...valueAttrs.value,
}));

const wrapperTheme = computed(() => themeProps('command-palette-input'));
const wrapperClass = computed(() =>
  cx(wrapperTheme.value.class, props.className, callerClass.value),
);
const wrapperStyle = computed(() =>
  toStyle(props.xstyle, props.style, callerStyle.value),
);

const inputClass = computed(() =>
  cx(
    'astryx-command-palette-input__input',
    isKeyboardFocus.value && 'astryx-command-palette-input__input--focus-visible',
  ),
);
</script>

<style>
@layer astryx-base {
  /* 官方 styles.wrapper（逐条翻译） */
  .astryx-command-palette-input {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    padding-inline: var(--spacing-4);
    padding-block: var(--spacing-3);
    flex-shrink: 0;
  }

  /* 官方 styles.icon：图标 span 需要显式 flex 居中，避免 line-height 偏移 */
  .astryx-command-palette-input__icon {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    color: var(--color-text-secondary);
  }

  /* 官方 styles.end：把 Spinner + endContent 靠右并保持统一间距 */
  .astryx-command-palette-input__end {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    flex-shrink: 0;
  }

  /* 官方 styles.spinner：延迟 Spinner 出现，避免近乎瞬时搜索的闪烁 */
  .astryx-command-palette-input__spinner {
    opacity: 1;
    transition-property: opacity;
    transition-duration: 1ms;
    transition-delay: 150ms;
  }

  @starting-style {
    .astryx-command-palette-input__spinner {
      opacity: 0;
    }
  }

  /* 官方 styles.input（逐条翻译） */
  .astryx-command-palette-input__input {
    flex: 1;
    min-width: 0;
    border-width: 0;
    border-style: none;
    background-color: transparent;
    color: var(--color-text-primary);
    font-family: var(--font-family-body);
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    padding: 0;
  }

  /* 16px 下限仅 iOS：iOS Safari 在聚焦控件小于 16px 时缩放页面 */
  @media (pointer: coarse) {
    @supports (-webkit-touch-callout: none) {
      .astryx-command-palette-input__input {
        font-size: max(1rem, var(--text-body-size));
      }
    }
  }

  .astryx-command-palette-input__input::placeholder {
    color: var(--color-text-secondary);
  }
}
</style>
