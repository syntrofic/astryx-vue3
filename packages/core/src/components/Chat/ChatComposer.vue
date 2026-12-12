<template>
  <div
    ref="rootEl"
    v-bind="rootProps"
    :class="[{'astryx-chat-composer--disabled': isDisabled}, props.className]"
    :style="props.style">
    <div
      v-if="statusPosition === 'top' && status"
      ref="statusEl"
      :class="statusClasses">
      <Icon :icon="status.type === 'error' ? 'error' : 'warning'" size="md" color="inherit" />
      {{ status.message }}
    </div>

    <slot name="drawer"><ChatContentNode :content="drawer" /></slot>

    <div
      ref="bodyEl"
      :class="bodyClasses"
      :style="toStyle(props.xstyle)"
      @click="handleBodyClick"
      @pointerdown.capture="handleBodyPointerDown"
      @focusin="handleBodyFocusCapture"
      @focusout="handleBodyBlurCapture">
      <div v-if="hasHeader" class="astryx-chat-composer__header">
        <div class="astryx-chat-composer__header-left">
          <slot name="header-actions"><ChatContentNode :content="headerActions" /></slot>
        </div>
        <div class="astryx-chat-composer__header-right">
          <slot name="header-context"><ChatContentNode :content="headerContext" /></slot>
        </div>
      </div>

      <div class="astryx-chat-composer__input-area">
        <slot name="input">
          <ChatComposerInput v-if="input === undefined" />
          <ChatContentNode v-else :content="input" />
        </slot>
      </div>

      <div class="astryx-chat-composer__footer">
        <div class="astryx-chat-composer__footer-left">
          <slot name="footer-actions"><ChatContentNode :content="footerActions" /></slot>
        </div>
        <div
          :class="[
            'astryx-chat-composer__footer-right',
            {'astryx-chat-composer__footer-right--interruptible': isDisabled && isStopShown},
          ]">
          <slot name="send-actions"><ChatContentNode :content="sendActions" /></slot>
          <slot name="send-button">
            <ChatSendButton v-if="sendButton === undefined" />
            <ChatContentNode v-else :content="sendButton" />
          </slot>
        </div>
      </div>
    </div>

    <div
      v-if="statusPosition === 'bottom' && status"
      ref="statusEl"
      :class="statusClasses">
      <Icon :icon="status.type === 'error' ? 'error' : 'warning'" size="md" color="inherit" />
      {{ status.message }}
    </div>
  </div>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Chat/ChatComposer.tsx（619 行）

/**
 * @file ChatComposer.vue
 * @input props: onSubmit / onStop / isStopShown / value / onChange / placeholder /
 *   isDisabled / density / elevation / drawer / headerActions / headerContext /
 *   input / footerActions / sendActions / sendButton / status / statusPosition /
 *   xstyle / className / style；slots: drawer / header-actions / header-context /
 *   input / footer-actions / send-actions / send-button
 * @output 聊天输入壳体：抽屉、头部、输入槽、页脚动作、发送按钮、状态条按垂直
 *   堆叠排列，带 chat 圆角容器、hover/focus 阴影与同心内圆角。稳定类
 *   `.astryx-chat-composer` + data-density。
 * @position Chat 家族核心实现；向输入与按钮 provide ChatComposerContext。
 *
 * 关键行为（逐条照抄官方）：
 * - 组件 CSS 变量 `--_chat-composer-radius` / `--_chat-composer-padding`，
 *   按钮同心圆角 `--_button-radius = max(--radius-element,
 *   calc(radius - padding))`；
 * - 受控/非受控 value；提交前 trim，空串不提交；提交后清空；
 * - canSend = 非空且未禁用；点击 body 空白处聚焦输入（优先 inputControlRef，
 *   回退 DOM 查询）；键盘焦点进入编辑器时加共享 focus ring；
 * - status 条按 `statusPosition` 放在 body 上/下，通过共享 polite/assertive
 *   live region 播报（error assertive、warning polite，首次渲染不播报）；
 * - `elevation='low'`：静息 low 阴影、hover/focus-within med；`'none'`：内缩边框
 *   + hover/focus 的内阴影环。
 *
 * 未移植（docs/parity/Chat.md 登记，TEMP-PENDING）：
 * - `useInteractionModalityTracking` 的全局交互模态跟踪 → 本组件的局部
 *   pointerdown/keydown 监听（语义等价）；
 * - 软件键盘（KeyboardSurfaceContext 的触摸焦点路由）。
 */

import {computed, onBeforeUnmount, onMounted, provide, ref, useAttrs, useSlots, useTemplateRef} from 'vue';
import {themeProps, toStyle} from '../../utils';
import {useMergedRootProps} from './chatInternals';
import {useAnnounceRenderedText} from '../../composables/useAnnounceRenderedText';
import {Icon} from '../Icon';
import ChatComposerInput from './ChatComposerInput.vue';
import ChatSendButton from './ChatSendButton.vue';
import {ChatContentNode} from './ChatContentNode';
import {
  ChatComposerContext,
  focusInKeyboardSurface,
  useKeyboardSurface,
  type ChatComposerInputControl,
} from './ChatContext';
import {isRenderable} from './chatInternals';
import {useChatTranslate} from './i18n';
import type {ChatComposerProps} from './ChatComposer.types';

const translate = useChatTranslate();

defineOptions({name: 'AstryxChatComposer', inheritAttrs: false});

const rootProps = useMergedRootProps(() => themeProps('chat-composer', {density: props.density}));

// 官方 keyboardSurface.ts：composer 是否在 ChatLayout 的键盘 surface 内。
const isKeyboardSurface = useKeyboardSurface();

const props = withDefaults(defineProps<ChatComposerProps>(), {
  onStop: undefined,
  isStopShown: false,
  value: undefined,
  onChange: undefined,
  placeholder: undefined,
  isDisabled: false,
  density: 'balanced',
  elevation: 'low',
  drawer: undefined,
  headerActions: undefined,
  headerContext: undefined,
  input: undefined,
  footerActions: undefined,
  sendActions: undefined,
  sendButton: undefined,
  status: undefined,
  statusPosition: 'bottom',
  xstyle: undefined,
  className: undefined,
  style: undefined,
});

const emit = defineEmits<{
  (event: 'submit', value: string): void;
  (event: 'change', value: string): void;
  (event: 'update:value', value: string): void;
  (event: 'stop'): void;
}>();

const attrs = useAttrs();
const slots = useSlots();

const placeholder = computed(
  () => props.placeholder ?? translate('@astryx.chat.composer.placeholder'),
);

// ---------------------------------------------------------------------------
// value（官方 useControllableState 语义）
// ---------------------------------------------------------------------------
const internalValue = ref('');
const isControlled = computed(() => props.value !== undefined);
const currentValue = computed(() =>
  isControlled.value ? (props.value ?? '') : internalValue.value,
);

function updateValue(next: string): void {
  if (!isControlled.value) {
    internalValue.value = next;
  }
  emit('update:value', next);
  emit('change', next);
}

const canSend = computed(
  () => currentValue.value.trim().length > 0 && !props.isDisabled,
);

function handleSubmit(value: string): void {
  const trimmed = value.trim();
  if (!trimmed || props.isDisabled) {
    return;
  }
  emit('submit', trimmed);
  updateValue('');
}

// ---------------------------------------------------------------------------
// composer context
// ---------------------------------------------------------------------------
const inputControlRef: {current: ChatComposerInputControl | null} = {current: null};

provide(ChatComposerContext, {
  get value() {
    return currentValue.value;
  },
  get placeholder() {
    return placeholder.value;
  },
  get isDisabled() {
    return props.isDisabled;
  },
  get isStopShown() {
    return props.isStopShown;
  },
  get canSend() {
    return canSend.value;
  },
  get onStop() {
    return props.onStop;
  },
  onChange: updateValue,
  onSubmit: handleSubmit,
  inputControlRef,
});

// ---------------------------------------------------------------------------
// body 交互：点击空白聚焦、键盘焦点 ring、模态跟踪（局部子集）
// ---------------------------------------------------------------------------
const bodyEl = ref<HTMLElement | null>(null);
const hasKeyboardEditorFocus = ref(false);
let modality: 'pointer' | 'keyboard' = 'pointer';

function isComposerEditor(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.matches(
      'textarea, [contenteditable="true"], [role="textbox"], [role="combobox"][contenteditable], input:not([type]), input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="tel"], input[type="password"]',
    )
  );
}

function handleBodyPointerDown(): void {
  modality = 'pointer';
  hasKeyboardEditorFocus.value = false;
}

function handleBodyFocusCapture(event: FocusEvent): void {
  hasKeyboardEditorFocus.value =
    isComposerEditor(event.target) && modality === 'keyboard';
}

function handleBodyBlurCapture(event: FocusEvent): void {
  const next = event.relatedTarget as Node | null;
  if (next == null || !(event.currentTarget as HTMLElement).contains(next)) {
    hasKeyboardEditorFocus.value = false;
  }
}

function handleBodyClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null;
  if (
    target?.closest('button, a, [role="button"], [contenteditable="true"], [data-astryx-token]')
  ) {
    return;
  }
  if (inputControlRef.current != null) {
    inputControlRef.current.focus();
    return;
  }
  const editable = bodyEl.value?.querySelector<HTMLElement>(
    '[contenteditable="true"], textarea',
  );
  if (editable != null) {
    focusInKeyboardSurface(editable, isKeyboardSurface);
  }
}

// 全局交互模态：keydown 记为键盘、pointerdown 记为指针（官方 modality tracking 的子集）。
const handleDocumentKeyDown = (): void => {
  modality = 'keyboard';
};
const handleDocumentPointerDown = (): void => {
  modality = 'pointer';
};

onMounted(() => {
  document.addEventListener('keydown', handleDocumentKeyDown, true);
  document.addEventListener('pointerdown', handleDocumentPointerDown, true);
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleDocumentKeyDown, true);
  document.removeEventListener('pointerdown', handleDocumentPointerDown, true);
});

// ---------------------------------------------------------------------------
// 已渲染属性
// ---------------------------------------------------------------------------
const hasHeader = computed(
  () => isRenderable(props.headerActions) || isRenderable(props.headerContext),
);

const bodyClasses = computed(() => [
  'astryx-chat-composer__body',
  `astryx-chat-composer__body--${props.elevation}`,
  {'astryx-chat-composer__body--compact': props.density === 'compact'},
  {'astryx-chat-composer__body--keyboard-focus': hasKeyboardEditorFocus.value},
]);

const statusClasses = computed(() => [
  'astryx-chat-composer__status',
  props.statusPosition === 'top'
    ? 'astryx-chat-composer__status--top'
    : 'astryx-chat-composer__status--bottom',
  {'astryx-chat-composer__status--error': props.status?.type === 'error'},
  {'astryx-chat-composer__status--warning': props.status?.type === 'warning'},
]);

const rootEl = useTemplateRef<HTMLDivElement>('rootEl');
defineExpose({el: rootEl});
const statusEl = useTemplateRef<HTMLDivElement>('statusEl');
useAnnounceRenderedText(
  statusEl,
  () => Boolean(props.status?.message),
  () => props.status?.type ?? '',
  () => ({skipFirstRender: true, politeness: props.status?.type === 'error' ? 'assertive' : 'polite'}),
);

void attrs;
void slots;
void emit;
</script>

<style>
@layer astryx-base {
  .astryx-chat-composer {
    position: relative;
    z-index: 0;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    --_chat-composer-radius: var(--radius-chat);
    --_chat-composer-padding: var(--spacing-3);
    --_button-radius: max(var(--radius-element), calc(var(--_chat-composer-radius) - var(--_chat-composer-padding)));
  }
  .astryx-chat-composer--disabled {
    opacity: 0.6;
    pointer-events: none;
  }
  .astryx-chat-composer__body:is(:disabled, [aria-disabled='true']) {
    cursor: default;
  }
  .astryx-chat-composer__body {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    padding: var(--_chat-composer-padding);
    gap: var(--spacing-2);
    border-radius: var(--_chat-composer-radius);
    background-color: var(--color-background-popover);
    cursor: text;
    transition-property: box-shadow, border-color;
    transition-timing-function: var(--ease-standard);
    /* 官方 Field/inputStyles.stylex.ts inputWrapperStyles.textField（共享模块内联） */
    transition-duration: var(--duration-fast);
  }
  @media (prefers-reduced-motion: reduce) {
    .astryx-chat-composer__body {
      transition-duration: 0;
    }
  }
  /* 官方 elevationStyles.low */
  .astryx-chat-composer__body--low {
    box-shadow: var(--shadow-low);
  }
  .astryx-chat-composer__body--low:hover:where(:not(:disabled, [aria-disabled='true'])) {
    box-shadow: var(--shadow-med);
  }
  .astryx-chat-composer__body--low:focus-within {
    box-shadow: var(--shadow-med);
  }
  /* 官方 elevationStyles.none */
  .astryx-chat-composer__body--none {
    border-width: var(--border-width);
    border-style: solid;
    border-color: var(--color-border-control, var(--color-border-emphasized));
    padding: calc(var(--_chat-composer-padding) - var(--border-width));
    box-shadow: none;
  }
  .astryx-chat-composer__body--none:focus-within {
    border-color: var(--color-accent);
    box-shadow: inset 0px 0px 0px 2px var(--color-accent-muted);
  }
  @media (hover: hover) {
    .astryx-chat-composer__body--none:hover:not(:focus-within):where(:not(:disabled, [aria-disabled='true'])) {
      box-shadow: inset 0px 0px 0px 2px color-mix(in srgb, var(--color-border-control, var(--color-border-emphasized)) 30%, transparent);
    }
  }
  .astryx-chat-composer__body--keyboard-focus:focus-within {
    outline-width: var(--focus-outline-width);
    outline-style: var(--focus-outline-style);
    outline-color: var(--focus-outline-color);
    outline-offset: var(--focus-outline-offset);
  }
  .astryx-chat-composer__body--compact {
    --_chat-composer-padding: var(--spacing-2);
    gap: var(--spacing-1);
  }
  .astryx-chat-composer__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
    min-height: 28px;
  }
  .astryx-chat-composer__header-left {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
  }
  .astryx-chat-composer__header-right {
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    margin-inline-start: auto;
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    color: var(--color-text-secondary);
  }
  .astryx-chat-composer__input-area {
    display: flex;
    flex-direction: column;
  }
  /* 官方 styles.textarea（默认输入为 ChatComposerInput 后该规则不被应用，保留以对齐声明面） */
  .astryx-chat-composer__textarea {
    width: 100%;
    resize: none;
    font-size: var(--text-body-size);
    line-height: var(--text-body-leading);
    font-family: var(--font-family-body);
    color: var(--color-text-primary);
    background-color: transparent;
    caret-color: var(--color-accent);
    overflow-y: auto;
    max-height: 176px;
  }
  .astryx-chat-composer__textarea::placeholder {
    color: var(--color-text-disabled);
  }
  .astryx-chat-composer__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-2);
    min-height: 32px;
  }
  .astryx-chat-composer__footer-left {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--spacing-1);
    min-width: 0;
  }
  .astryx-chat-composer__footer-right {
    display: flex;
    align-items: center;
    gap: var(--spacing-1);
    flex-shrink: 0;
  }
  .astryx-chat-composer__footer-right--interruptible {
    pointer-events: auto;
  }
  .astryx-chat-composer__status {
    position: relative;
    z-index: 0;
    display: flex;
    align-items: center;
    gap: var(--spacing-2);
    padding-inline: var(--spacing-4);
    font-size: var(--text-supporting-size);
    line-height: var(--text-supporting-leading);
    font-family: var(--font-family-body);
  }
  .astryx-chat-composer__status--top {
    padding-top: var(--_chat-composer-padding);
    padding-bottom: calc(var(--_chat-composer-padding) + var(--_chat-composer-radius));
    margin-bottom: calc(-1 * var(--_chat-composer-radius));
    border-start-start-radius: var(--_chat-composer-radius);
    border-start-end-radius: var(--_chat-composer-radius);
  }
  .astryx-chat-composer__status--bottom {
    padding-top: calc(var(--_chat-composer-padding) + var(--_chat-composer-radius));
    padding-bottom: var(--_chat-composer-padding);
    margin-top: calc(-1 * var(--_chat-composer-radius));
    border-end-start-radius: var(--_chat-composer-radius);
    border-end-end-radius: var(--_chat-composer-radius);
  }
  .astryx-chat-composer__status--error {
    background-color: var(--color-error-muted);
    color: var(--color-on-error-muted);
  }
  .astryx-chat-composer__status--warning {
    background-color: var(--color-warning-muted);
    color: var(--color-on-warning-muted);
  }
  @media (forced-colors: active) {
    .astryx-chat-composer__status--error,
    .astryx-chat-composer__status--warning {
      outline-width: 1px;
      outline-style: solid;
      outline-color: CanvasText;
      outline-offset: -1px;
    }
  }
}
</style>
