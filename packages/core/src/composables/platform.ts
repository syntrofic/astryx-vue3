// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/isApplePlatform.ts + src/utils/ime.ts

/**
 * @file platform.ts
 * @output isApplePlatform / isImeKeyEvent / IME_PROCESSING_KEY_CODE
 * @position 平台/输入法判定：useHotkeys（`mod` 键）与 Kbd 共用同一份平台检测，
 *   保证「展示的快捷键」与「实际处理的快捷键」一致；IME 组合输入期间不触发
 *   全局快捷键（否则中文/日文输入法在组词时会误触）。
 *
 * 语义差异：与官方逐行一致。
 */

/** IME 正在处理按键时 keyCode 的值（部分引擎仍只给 keyCode）。 */
export const IME_PROCESSING_KEY_CODE = 229;

/**
 * 当前平台是否 macOS/iOS。
 * 优先用 User-Agent Client Hints（现代 Chrome/Edge），它没有给出平台名时回退到
 * `navigator.platform`（已废弃但普遍可用）。
 */
export function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const uaData =
    'userAgentData' in navigator
      ? (navigator as Navigator & {userAgentData?: unknown}).userAgentData
      : null;
  if (uaData && typeof uaData === 'object' && 'platform' in uaData) {
    const uaPlatform = (uaData as {platform?: unknown}).platform;
    const named = typeof uaPlatform === 'string' ? uaPlatform.trim() : '';
    // 空串与规范哨兵 'Unknown' 都表示「说不出」，应回退而不是判为「非 Apple」。
    if (named !== '' && named.toLowerCase() !== 'unknown') {
      return /mac/i.test(named);
    }
  }
  return /Mac|iPhone|iPad|iPod/.test(navigator.platform ?? '');
}

/** 该键盘事件是否处于 IME 组合输入中。 */
export function isImeKeyEvent(event: {
  isComposing?: boolean;
  keyCode?: number;
}): boolean {
  return (
    event.isComposing === true || event.keyCode === IME_PROCESSING_KEY_CODE
  );
}
