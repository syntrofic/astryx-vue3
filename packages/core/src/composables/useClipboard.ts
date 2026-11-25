// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useClipboard.ts

/**
 * @file useClipboard.ts
 * @output useClipboard / useClipboardCopy / UseClipboardOptions /
 *   UseClipboardReturn / UseClipboardCopyOptions / UseClipboardCopyReturn
 * @position 复制到剪贴板的共享行为：写入剪贴板、短暂的 `isCopied` 标记及其复位
 *   计时、可选的 polite 屏幕阅读器播报。CodeBlock / Timestamp / Markdown 等
 *   复制控件都薄薄地套在它上面，而不是各自重新推导计时/播报细节。
 *
 * 官方语义（逐条保留）：
 * - 先试异步 Clipboard API；frame 的 permissions policy 拒绝 `clipboard-write`
 *   时直接用 copy 命令（避免浏览器对每次尝试记一条策略违规）；写被拒绝
 *   （NotAllowedError）时再退回 copy 命令。copy 命令通过 `copy` 事件的
 *   clipboardData 写入，不夺焦点、不改选区。
 * - 写入失败是静默 no-op：`copy()` resolve false，`isCopied` 不变；内部
 *   `useClipboardCopy` 会置 `isFailed`（CodeBlock 的叉号），并可用
 *   `announceFailure` 以 assertive 播报、`onError` 上报。
 * - 成功：`isCopied` true、可选 polite 播报、（重新）开始复位计时；快速连续
 *   复制会重启计时，保证确认状态持续完整时长；卸载清理计时器，进行中的写入
 *   不再 setState。
 * - `resetAfterMs` 默认 2000。
 *
 * 语义差异（Vue ↔ React）：
 * - Vue 版 `useClipboard` 接受**响应式**的 options（`announce`/`resetAfterMs`
 *   可为 getter），在 copy 调用时读取最新值。
 * - `isCopied`/`isFailed` 为只读 `Ref<boolean>`；计时器在 `onScopeDispose`
 *   （组件卸载 / effect scope 停止）清理，卸载后的写入不再改状态。
 * - announce 复用本仓 useAnnounce 的 live region 路由。
 */

import {
  getCurrentScope,
  onScopeDispose,
  readonly,
  shallowRef,
  toValue,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
import {useAnnounce} from './useAnnounce';

/** `isCopied` 在成功复制后保持多久再复位（毫秒）。 */
const DEFAULT_RESET_AFTER_MS = 2000;

/**
 * 本文档是否允许使用异步 Clipboard API 写入。permissions policy 不允许
 * `clipboard-write` 的 frame（sandbox 查看器、embed）会拒绝写入并为每次尝试
 * 记一条策略违规。没有 policy API 时直接尝试。
 */
function clipboardWriteAllowed(): boolean {
  const doc = document as Document & {
    permissionsPolicy?: {allowsFeature?: (feature: string) => boolean};
    featurePolicy?: {allowsFeature?: (feature: string) => boolean};
  };
  const policy = doc.permissionsPolicy ?? doc.featurePolicy;
  return typeof policy?.allowsFeature === 'function'
    ? policy.allowsFeature('clipboard-write')
    : true;
}

/**
 * 用浏览器的 copy 命令复制文本：在异步 Clipboard API 被拒绝的地方，一次点击
 * 仍能执行它。文本通过命令触发的 `copy` 事件写入，因此没有元素被聚焦或选中：
 * hover card 或打开的模态 dialog 里的控件两者都保留。
 * @throws 浏览器没有复制时
 */
function copyThroughCopyCommand(text: string): void {
  const activation = (
    navigator as Navigator & {userActivation?: {isActive: boolean}}
  ).userActivation;
  if (activation?.isActive === false) {
    throw new Error('The copy command runs only in a click or a key press.');
  }
  let written = false;
  const write = (event: ClipboardEvent): void => {
    if (event.clipboardData == null) {
      return;
    }
    event.clipboardData.setData('text/plain', text);
    event.preventDefault();
    // 这次复制属于本 hook，页面的 copy handler 不得改写。
    event.stopImmediatePropagation();
    written = true;
  };
  window.addEventListener('copy', write, true);
  let copied: boolean;
  try {
    copied = document.execCommand('copy');
  } finally {
    window.removeEventListener('copy', write, true);
  }
  if (!copied || !written) {
    throw new Error('The browser did not copy the text.');
  }
}

/**
 * 先走异步 Clipboard API。frame 拒绝它时改用 copy 命令（策略在尝试前就说明，
 * 浏览器会记为违规），写入被浏览器拒绝时也改用 copy 命令。
 */
async function writeClipboardText(text: string): Promise<void> {
  if (!clipboardWriteAllowed()) {
    copyThroughCopyCommand(text);
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'NotAllowedError')) {
      throw error;
    }
    try {
      copyThroughCopyCommand(text);
    } catch {
      // 浏览器的拒绝比 copy 命令的失败更有信息量。
      throw error;
    }
  }
}

/** {@link useClipboard} 的选项。 */
export interface UseClipboardOptions {
  /**
   * 成功复制后向 polite live region 播报的消息。只换控件的 `aria-label` 不能
   * 可靠地被屏幕阅读器播报，因此传入本地化的确认语（如「已复制」）。省略则不
   * 播报。
   */
  announce?: MaybeRefOrGetter<string | undefined>;
  /**
   * 成功复制后 `isCopied` 保持 true 的毫秒数，之后复位。
   * @default 2000
   */
  resetAfterMs?: MaybeRefOrGetter<number | undefined>;
}

/** {@link useClipboard} 的返回值。 */
export interface UseClipboardReturn {
  /**
   * 把 `text` 写入剪贴板。成功时 `isCopied` 置 true、按配置播报、（重新）开始
   * 复位计时，并 resolve true。frame 拒绝异步 Clipboard API 或浏览器拒绝写入时，
   * 在读者的点击/按键内用 copy 命令复制。失败是静默 no-op：copied 状态不变，
   * resolve false。
   */
  copy: (text: string) => Promise<boolean>;
  /** 最近一次成功复制后的 `resetAfterMs` 内为 true。 */
  isCopied: Readonly<Ref<boolean>>;
}

/**
 * 复制到剪贴板的行为（公开 hook）。
 *
 * @example
 * ```ts
 * const {copy, isCopied} = useClipboard({announce: '已复制'});
 * // <button @click="copy(text)">…</button>
 * ```
 */
export function useClipboard(
  options: UseClipboardOptions = {},
): UseClipboardReturn {
  const {copy, isCopied} = useClipboardCopy(options);
  return {copy, isCopied};
}

/** {@link useClipboardCopy} 的选项：公开选项加上失败上报所需的。 */
export interface UseClipboardCopyOptions extends UseClipboardOptions {
  /** 写入失败时向 assertive live region 播报的消息。 */
  announceFailure?: MaybeRefOrGetter<string | undefined>;
  /**
   * 写入失败时以 rejection 调用一次。`copy` 仍 resolve false，`isCopied` 不变。
   */
  onError?: (error: unknown) => void;
}

/** {@link useClipboardCopy} 的返回值。 */
export interface UseClipboardCopyReturn extends UseClipboardReturn {
  /** 最近一次写入失败后的 `resetAfterMs` 内为 true，直到一次写入成功。 */
  isFailed: Readonly<Ref<boolean>>;
}

/**
 * {@link useClipboard} 的实现，外加复制控件需要展示的失败状态
 * （CodeBlock 的叉号与它的 onCopyError）。不作为包的公开 API 导出。
 */
export function useClipboardCopy(
  options: UseClipboardCopyOptions = {},
): UseClipboardCopyReturn {
  const announce = useAnnounce();
  const isCopied = shallowRef(false);
  const isFailed = shallowRef(false);
  let isMounted = true;
  let resetTimer: ReturnType<typeof setTimeout> | null = null;
  let failedTimer: ReturnType<typeof setTimeout> | null = null;

  // 与消费者挂载同步：卸载清理计时器，进行中的写入不再改状态。
  if (getCurrentScope() != null) {
    onScopeDispose(() => {
      isMounted = false;
      if (resetTimer != null) {
        clearTimeout(resetTimer);
        resetTimer = null;
      }
      if (failedTimer != null) {
        clearTimeout(failedTimer);
        failedTimer = null;
      }
    });
  }

  const copy = async (text: string): Promise<boolean> => {
    // Pin the copy policy for this write, like the upstream event callback.
    const resetAfterMs =
      toValue(options.resetAfterMs) ?? DEFAULT_RESET_AFTER_MS;
    const successMessage = toValue(options.announce);
    const failureMessage = toValue(options.announceFailure);
    const onError = options.onError;
    try {
      await writeClipboardText(text);
    } catch (error) {
      if (!isMounted) {
        onError?.(error);
        return false;
      }
      // 失败不改变 copied 状态；它与一次成功复制显示同样长的时间。
      isFailed.value = true;
      if (failedTimer != null) {
        clearTimeout(failedTimer);
      }
      failedTimer = setTimeout(() => {
        failedTimer = null;
        isFailed.value = false;
      }, resetAfterMs);
      if (failureMessage) {
        // 失败是错误，屏幕阅读器应立即听到。
        announce(failureMessage, 'assertive');
      }
      onError?.(error);
      return false;
    }
    if (!isMounted) {
      return true;
    }
    if (failedTimer != null) {
      clearTimeout(failedTimer);
      failedTimer = null;
    }
    isFailed.value = false;
    isCopied.value = true;
    if (successMessage) {
      announce(successMessage);
    }
    // 每次复制重启复位计时，否则快速再次复制会被上一次的计时提前复位。
    if (resetTimer != null) {
      clearTimeout(resetTimer);
    }
    resetTimer = setTimeout(() => {
      resetTimer = null;
      isCopied.value = false;
    }, resetAfterMs);
    return true;
  };

  return {
    copy,
    isCopied: readonly(isCopied) as Readonly<Ref<boolean>>,
    isFailed: readonly(isFailed) as Readonly<Ref<boolean>>,
  };
}
