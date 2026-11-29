<template>
  <span ref="rootEl" v-bind="rootProps()">
    <kbd
      v-for="part in parts"
      :key="part.reactKey"
      aria-hidden="true"
      class="astryx-kbd-key">{{ displayFor(part.key) }}</kbd>
  </span>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Kbd/Kbd.tsx（259 行）

/**
 * @file Kbd.vue
 * @input props：keys（必填）+ 透传属性
 * @output 键盘快捷键：<span role="img" aria-label=…> 包一组 <kbd aria-hidden="true">。
 *   稳定类名 .astryx-kbd（根）与 .astryx-kbd-key（每个键帽）
 * @position 核心实现；平台感知（mod → ⌘/Ctrl）且 SSR 安全。
 *
 * SSR 安全：官方 `useSyncExternalStore(subscribe, isApplePlatform, () => false)`
 * 在服务端用非 Apple 快照、客户端挂载后切到真实平台。Vue 版等价实现：
 * 水合使用服务端快照，挂载后切到客户端平台；纯客户端挂载直接检测平台。
 */

import {computed, getCurrentInstance, inject, normalizeStyle, onMounted, ref, ssrContextKey, useAttrs, useTemplateRef, type CSSProperties} from 'vue';
import {cx, themeProps, toStyle, type ClassInput} from '../../utils';
import {devPropError} from '../../composables/devWarning';
import {isApplePlatform} from '../../composables/platform';
import {useElementRef} from '../../composables/useMergedRefs';
import {
  registerEnglishFallback,
  useComponentTranslator,
  type TranslatorFn,
} from '../../i18n';
import english from '../../i18n/generated-english/Kbd/Kbd.generated';
import type {KbdProps} from './Kbd.types';

registerEnglishFallback(english);

defineOptions({name: 'AstryxKbd', inheritAttrs: false});

const props = defineProps<KbdProps>();

// 官方：Provider 绑定 translator（只注册 Kbd 自己命名的英文，见文件头 import）。
const t = useComponentTranslator();

const attrs = useAttrs();
const rootEl = useTemplateRef<HTMLSpanElement>('rootEl');
defineExpose({el: rootEl});
useElementRef(() => rootEl.value, () => props.elementRef);

// Vue 3.5 assigns vnode.el before setup when hydrating server markup.
const isHydrating = getCurrentInstance()?.vnode.el != null;
const isServerRendering = inject(ssrContextKey, null) != null;
const isMac = ref(!isServerRendering && !isHydrating && typeof window !== 'undefined' && isApplePlatform());
if (isHydrating) {
  onMounted(() => { isMac.value = isApplePlatform(); });
}

/** Symbols that every platform shows. Modifier text depends on the platform. */
const KEY_DISPLAY = new Map<string, string>([
  ['enter', '\u21B5'], // ↵
  ['backspace', '\u232B'], // ⌫
  ['tab', '\u21E5'], // ⇥
  ['up', '\u2191'],
  ['down', '\u2193'],
  ['left', '\u2190'],
  ['right', '\u2192'],
  ['plus', '+'],
]);

const APPLE_MODIFIER_DISPLAY = new Map<string, string>([
  ['mod', '\u2318'], // ⌘
  ['meta', '\u2318'], // ⌘ — the Command key
  ['ctrl', '\u2303'], // ⌃
  ['alt', '\u2325'], // ⌥
  ['shift', '\u21E7'], // ⇧
]);

/** Catalog keys for the modifiers' short text elsewhere and before hydration. */
const MODIFIER_SHORT_TEXT = new Map<string, string>([
  ['mod', '@astryx.kbd.key.controlShort'],
  ['ctrl', '@astryx.kbd.key.controlShort'],
  ['alt', '@astryx.kbd.key.altShort'],
  ['shift', '@astryx.kbd.key.shiftShort'],
  ['meta', '@astryx.kbd.key.windowsShort'],
]);

const KBD_KEY_ALIASES = new Map<string, string>([
  ['esc', 'escape'],
  ['return', 'enter'],
]);

/** The server render has no platform, so it uses the non-Apple text. */
function getKeyDisplay(key: string, mac: boolean, translator: TranslatorFn): string {
  const appleSymbol = mac ? APPLE_MODIFIER_DISPLAY.get(key) : undefined;
  if (appleSymbol != null) {
    return appleSymbol;
  }
  const shortText = mac ? undefined : MODIFIER_SHORT_TEXT.get(key);
  if (shortText != null) {
    return translator(shortText);
  }
  if (key === 'escape') {
    return translator('@astryx.kbd.key.escapeShort');
  }
  return KEY_DISPLAY.get(key) ?? key.toUpperCase();
}

/**
 * Spoken-word labels for screen readers. The visual glyphs cannot be announced
 * meaningfully, so the accessible name is built from these words instead.
 */
const KEY_LABEL = new Map<string, string>([
  ['ctrl', '@astryx.kbd.key.control'],
  ['alt', '@astryx.kbd.key.alt'],
  ['shift', '@astryx.kbd.key.shift'],
  ['enter', '@astryx.kbd.key.enter'],
  ['backspace', '@astryx.kbd.key.backspace'],
  ['escape', '@astryx.kbd.key.escape'],
  ['tab', '@astryx.kbd.key.tab'],
  ['up', '@astryx.kbd.key.up'],
  ['down', '@astryx.kbd.key.down'],
  ['left', '@astryx.kbd.key.left'],
  ['right', '@astryx.kbd.key.right'],
  ['plus', '@astryx.kbd.key.plus'],
]);

function getKeyLabel(key: string, mac: boolean, translator: TranslatorFn): string {
  if (key === 'mod') {
    return translator(mac ? '@astryx.kbd.key.command' : '@astryx.kbd.key.control');
  }
  const labelKey = KEY_LABEL.get(key);
  return labelKey ? translator(labelKey) : key.toUpperCase();
}

interface KeyPart {
  key: string;
  reactKey: string;
}

const parts = computed<KeyPart[]>(() => {
  if (import.meta.env.DEV && typeof props.keys !== 'string') {
    throw devPropError(
      'Kbd',
      'keys',
      'must be a string of keys joined by "+", for example <Kbd keys="mod+k" />. Kbd does not read children.',
    );
  }
  const keyOccurrences = new Map<string, number>();
  return props.keys
    .split('+')
    .map((key) => key.trim().toLowerCase())
    .map((sourceKey) => {
      const occurrence = keyOccurrences.get(sourceKey) ?? 0;
      keyOccurrences.set(sourceKey, occurrence + 1);
      return {
        key: KBD_KEY_ALIASES.get(sourceKey) ?? sourceKey,
        reactKey: `${sourceKey}:${occurrence}`,
      };
    });
});

// Screen-reader name: the joined spoken labels (e.g. "Command + K").
const accessibleName = computed(() =>
  parts.value
    .map(({key}) => getKeyLabel(key, isMac.value, t))
    .reduce(
      (shortcut, key, index) =>
        index === 0 ? key : t('@astryx.kbd.shortcut', {shortcut, key}),
      '',
    ),
);

function displayFor(key: string): string {
  return getKeyDisplay(key, isMac.value, t);
}

function rootProps() {
  const {class: callerClass, style: callerStyle, ...rest} = attrs;
  const theme = themeProps('kbd');
  return {
    ...rest,
    ...theme,
    role: 'img',
    'aria-label': accessibleName.value,
    class: cx(theme.class, props.className, callerClass as ClassInput),
    style: toStyle(props.xstyle,
      callerStyle == null ? undefined : normalizeStyle([callerStyle]) as CSSProperties, props.style),
  };
}
</script>

<style>
@layer astryx-base {
  /* 官方 Kbd.tsx styles.wrapper */
  .astryx-kbd {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-1);
    flex-shrink: 0;
  }

  /* 官方 Kbd.tsx styles.kbd（每个键帽） */
  .astryx-kbd-key {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: var(--spacing-5);
    height: var(--spacing-5);
    /* The theme height holds while one line of text fits. A taller line grows the badge. */
    min-height: 1lh;
    padding-inline: var(--spacing-1);
    border-radius: var(--radius-inner);
    background-color: var(--color-neutral);
    border-bottom-width: 2px;
    border-bottom-style: solid;
    border-bottom-color: var(--color-border-emphasized);
    color: var(--color-text-primary);
    font-family: var(--font-family-body);
    font-size: var(--text-supporting-size);
    font-weight: var(--font-weight-medium);
    line-height: var(--text-supporting-leading);
    user-select: none;
  }
}
</style>
