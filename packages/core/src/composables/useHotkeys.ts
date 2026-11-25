// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useHotkeys.ts

/**
 * @file useHotkeys.ts
 * @output useHotkeys / Hotkey
 * @position 应用级全局键盘快捷键。`mod` 使用与 Kbd 相同的 isApplePlatform 判定，
 *   保证「展示的快捷键」与「实际处理的快捷键」一致。
 *
 * 官方语义（逐条保留）：
 * - 每个 hook 实例挂一个 window keydown 监听；快捷键定义在事件里实时读取，
 *   重渲染更新行为而不重新订阅。
 * - 一个事件只触发第一个匹配的快捷键；匹配后 `preventDefault()` 再调用 onPress。
 * - `defaultPrevented` 的事件与 IME 组合输入中的事件跳过。
 * - 焦点在 input/textarea/select/contenteditable 时默认不触发，除非
 *   `allowInInputs: true`。
 * - `mod` = macOS 上 ⌘、其它平台 Ctrl；非 shift 修饰键必须精确匹配（`k` 不会
 *   在 `mod+k` 时触发）；未指定 shift 时忽略 shift 状态。
 * - 按键别名：esc/space/up/down/left/right/return/plus。
 *
 * 无障碍（WCAG 2.1.4 — Character Key Shortcuts）：单字符无修饰键的快捷键必须
 * 提供关闭/重映射/仅在相关组件聚焦时生效的机制（isDisabled 可承接用户开关）。
 *
 * 语义差异（Vue ↔ React）：
 * - `hotkeys` 接受 `MaybeRefOrGetter<Hotkey[]>`（React 用 ref 保存最新定义并
 *   在 effect 里同步；Vue 直接读 getter）。
 * - 监听在 `onMounted` 挂载、`onBeforeUnmount` 移除；SSR 不触碰 window。
 * - 官方只为整个组件挂一次监听；Vue 版一致。
 */

import {
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  toValue,
  type MaybeRefOrGetter,
} from 'vue';
import {isApplePlatform, isImeKeyEvent} from './platform';

/** 一条键盘快捷键注册。 */
export interface Hotkey {
  /**
   * 组合键，如 'mod+k'、'?'、'c'、'escape'。
   * 'mod' = macOS 上 ⌘，其它平台 Ctrl。
   *
   * 格式：以 '+' 分隔的修饰键（mod、ctrl、meta、shift、alt）后跟最终按键，
   * 最终按键与 event.key 大小写不敏感比较。
   * 具名键：'escape'、'enter'、'space'、'up'、'down'、'left'、'right'
   * （方向键名映射到 ArrowUp/ArrowDown/ArrowLeft/ArrowRight）。
   * 字面 '+' 键用 'plus'。
   *
   * Shift 语义：未指定 'shift' 时忽略 shift 状态，于是单字母无论是否按 shift
   * 都匹配；指定 'shift' 时要求按住 shift，且最终按键仍与 event.key 比较 ——
   * 对 shift 会变换的标点（如 US 布局 shift+/ 产生 '?'）请直接注册产生的字符。
   */
  keys: string;
  /** 组合键匹配时调用；事件已调用 preventDefault()。 */
  onPress: (event: KeyboardEvent) => void;
  /**
   * 焦点在 input/textarea/select/contenteditable 时也触发。
   * @default false
   */
  allowInInputs?: boolean;
  /** 临时禁用该快捷键而不注销它。 */
  isDisabled?: boolean;
}

/** 组合键最终按键别名，归一化为 event.key 的值。 */
const KEY_ALIASES: Record<string, string> = {
  esc: 'escape',
  space: ' ',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
  return: 'enter',
  plus: '+',
};

/** 事件目标是否是「默认应让全局快捷键沉默」的输入面。 */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/** keydown 事件是否匹配 '+'-分隔的组合键字符串。 */
function matchesCombo(
  keys: string,
  event: KeyboardEvent,
  isApple: boolean,
): boolean {
  const parts = keys
    .toLowerCase()
    .split('+')
    .map(part => part.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    return false;
  }

  const key = parts[parts.length - 1];
  if (key == null) {
    return false;
  }
  const mods = new Set(parts.slice(0, -1));

  const wantsMod = mods.has('mod');
  const wantsCtrl = mods.has('ctrl') || (wantsMod && !isApple);
  const wantsMeta = mods.has('meta') || (wantsMod && isApple);
  const wantsAlt = mods.has('alt');
  const wantsShift = mods.has('shift');

  // 非 shift 修饰键必须精确匹配，`k` 不会在 `mod+k` 时触发。
  if (event.ctrlKey !== wantsCtrl) {
    return false;
  }
  if (event.metaKey !== wantsMeta) {
    return false;
  }
  if (event.altKey !== wantsAlt) {
    return false;
  }
  // Shift 仅在显式指定时强制 —— 见 Hotkey.keys 文档。
  if (wantsShift && !event.shiftKey) {
    return false;
  }

  const expected = KEY_ALIASES[key] ?? key;
  return event.key.toLowerCase() === expected;
}

/**
 * 在 window 上注册全局键盘快捷键。
 *
 * 每个 hook 实例一个 keydown 监听；定义实时读取，因此重渲染更新行为无需重新
 * 订阅。一个事件只触发第一个匹配的快捷键。
 *
 * @example
 * ```ts
 * useHotkeys([
 *   {keys: 'mod+k', onPress: () => openCommandPalette()},
 *   {keys: 'escape', onPress: () => closePanel(), allowInInputs: true},
 *   {keys: 'c', onPress: () => compose(), isDisabled: isModalOpen},
 * ]);
 * ```
 */
export function useHotkeys(hotkeys: MaybeRefOrGetter<Hotkey[]>): void {
  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || isImeKeyEvent(event)) {
      return;
    }
    const isApple = isApplePlatform();
    const isTyping = isTypingTarget(event.target);
    for (const hotkey of toValue(hotkeys)) {
      if (hotkey.isDisabled) {
        continue;
      }
      if (isTyping && !hotkey.allowInInputs) {
        continue;
      }
      if (matchesCombo(hotkey.keys, event, isApple)) {
        event.preventDefault();
        hotkey.onPress(event);
        return;
      }
    }
  };

  if (getCurrentInstance() == null) {
    // 组件外调用：立即绑定（测试/命令式场景）。
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleKeyDown);
    }
    return;
  }

  onMounted(() => {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleKeyDown);
    }
  });
  onBeforeUnmount(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', handleKeyDown);
    }
  });
}
