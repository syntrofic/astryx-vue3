// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/hooks/useStreamingText.ts（225 行）

/**
 * @file useStreamingText.ts
 * @input 目标文本（可响应）、是否正在流式（可响应）、可选速度；useMediaQuery；useTheme
 * @output useStreamingText：把成块到达的流式文本平滑成逐字揭示的可见文本
 * @position 核心 composable；Markdown 的 isStreaming 平滑层。
 *   节奏来自 motion 令牌（`--duration-fast-min`），无主题时用回退值。
 *
 * SYNC: When modified, update:
 * - /packages/core/src/composables/index.ts (exports，由 Lead 维护)
 * - /packages/core/src/components/Markdown/Markdown.test.ts (流式用例)
 *
 * Vue 语义映射（与官方同名同义）：
 * - 官方签名 `(targetText: string, isStreaming: boolean, options?) => string`；
 *   Vue 版接受 `MaybeRefOrGetter`，返回 `ComputedRef<string>`（模板自动解包），
 *   每次读取都给出与 React 每次 render 相同的当前可见文本。
 * - 官方在 render 期间调整 restart 状态；Vue 用 `flush: 'sync'` 的 watcher
 *   做同一件事（在组件重新渲染前生效），保证 `isStreaming` 变 false 时同一次
 *   渲染直接吸附到全文。
 * - SSR 安全：服务端不触碰 `requestAnimationFrame` / `window`（动画面循环只在
 *   `onMounted` / 客户端 watcher 中启动），首帧返回空串（`restart.len = 0`），
 *   与官方 SSR 首帧一致；`isStreaming=false` 时任何环境都直接返回全文。
 */

import {
  computed,
  getCurrentScope,
  onMounted,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type MaybeRefOrGetter,
} from 'vue';
import {useMediaQuery} from './useMediaQuery';
import {useTheme} from '../theme/useTheme';

/**
 * 流式文本揭示速度预设（官方 `StreamingTextSpeed`）：
 * - `'natural'` — 稳定逐字揭示（约 10 个 UTF-16 码元 / tick）
 * - `'fast'` — 更快，随积压量缩放（约 4 个码元 / tick）
 * - `'instant'` — 无动画，立即返回全文
 */
export type StreamingTextSpeed = 'natural' | 'fast' | 'instant';

/** `useStreamingText` 选项（官方 `UseStreamingTextOptions`）。 */
export interface UseStreamingTextOptions {
  /**
   * 文本揭示速度。
   * @default 'natural'
   */
  speed?: StreamingTextSpeed;
}

// 无 Theme provider 时的回退值（官方 FALLBACK_TICK_MS / FALLBACK_TICK_MS_FAST）。
const FALLBACK_TICK_MS = 50;
const FALLBACK_TICK_MS_FAST = 8;

/** 把 CSS 时长字符串（`"175ms"` / `"0.15s"`）解析成毫秒；无法解析返回 null。 */
function parseDuration(value: string): number | null {
  const ms = value.match(/^([\d.]+)ms$/);
  if (ms) {
    return parseFloat(ms[1] ?? '');
  }
  const s = value.match(/^([\d.]+)s$/);
  if (s) {
    return parseFloat(s[1] ?? '') * 1000;
  }
  return null;
}

const CHARS_PER_TICK = {
  natural: 10,
  fast: 4,
  instant: Infinity,
} as const;

// 共享一个 segmenter：粒度固定，locale 不改变 grapheme 边界（官方同款）。
const graphemeSegmenter =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, {granularity: 'grapheme'})
    : null;

function isLowSurrogate(codeUnit: number): boolean {
  return codeUnit >= 0xdc00 && codeUnit <= 0xdfff;
}

/**
 * 把 UTF-16 码元偏移吸附到所在 grapheme cluster 的起点，避免在代理对、
 * flag 序列或 ZWJ emoji 中间切片（官方 `snapToGraphemeBoundary` 逐字移植）。
 *
 * 没有 `Intl.Segmenter` 时回退为「避开孤立低代理项」——比完全不检查窄，
 * 与官方回退路径一致。
 */
export function snapToGraphemeBoundary(text: string, offset: number): number {
  if (offset <= 0 || offset >= text.length) {
    return offset;
  }
  if (graphemeSegmenter) {
    // 上面的边界判断保证 offset 在范围内，`containing` 有值；`??` 满足类型。
    return graphemeSegmenter.segment(text).containing(offset)?.index ?? offset;
  }
  return isLowSurrogate(text.charCodeAt(offset)) ? offset - 1 : offset;
}

interface RevealState {
  /** 揭示 epoch；restart/revealed 的 epoch 不同说明 revealed 已失效。 */
  epoch: number;
  /** 该 epoch 内已揭示的 UTF-16 码元数。 */
  len: number;
}

/**
 * 把成块到达的流式文本平滑成稳定的逐字揭示。
 *
 * 返回的文本朝 `targetText` 稳定增长；`isStreaming` 为 false 时立即返回全文。
 * 用户偏好减少动态效果时跳过渐进揭示、立即返回全文。
 *
 * 揭示节奏按固定 UTF-16 码元数 / tick 推进（不是按单词或 Markdown 语法边界），
 * 但渲染切片总会吸附回最近的 grapheme cluster 边界，因此不会渲染半个 emoji。
 *
 * @example
 * ```
 * const displayed = useStreamingText(rawText, isStreaming);
 * // <Markdown :isStreaming="isStreaming">{{ displayed }}</Markdown>
 * ```
 *
 * @example
 * ```
 * const displayed = useStreamingText(rawText, isStreaming, {speed: 'fast'});
 * ```
 */
export function useStreamingText(
  targetText: MaybeRefOrGetter<string>,
  isStreaming: MaybeRefOrGetter<boolean>,
  options?: MaybeRefOrGetter<UseStreamingTextOptions | undefined>,
): ComputedRef<string> {
  const speed = computed(() => toValue(options)?.speed ?? 'natural');

  // tick 间隔来自 motion 令牌：natural 用 `--duration-fast-min` 的 1/10，
  // fast 用 1/20，最少 4ms（官方公式）。
  const theme = useTheme();
  const tickMs = computed<number>(() => {
    if (speed.value === 'instant') {
      return 0;
    }
    const base = parseDuration(theme.token('--duration-fast-min'));
    if (base == null) {
      return speed.value === 'fast' ? FALLBACK_TICK_MS_FAST : FALLBACK_TICK_MS;
    }
    const tick = speed.value === 'fast' ? base / 20 : base / 10;
    return Math.max(4, Math.round(tick));
  });

  // 揭示起点：文本清空（新消息）时为 0；流结束（isStreaming=false）时吸附到全文。
  // 状态而非 ref 对齐官方语义：被丢弃的渲染连同它的调整一起消失（Vue 无此场景，
  // 仍用 state 保证「只按 chunk 不调整」）。
  const restart = shallowRef<RevealState>({epoch: 0, len: 0});
  const revealed = shallowRef<RevealState>({epoch: 0, len: 0});

  // 官方在 render 期间同步调整 restart；这里用 sync watcher 在组件重渲染前完成。
  const wasStreaming = shallowRef(toValue(isStreaming));
  watch(
    [() => toValue(targetText), () => toValue(isStreaming)],
    ([text, streaming]) => {
      const revealedState = revealed.value;
      const restartState = restart.value;
      const displayedLen =
        revealedState.epoch === restartState.epoch
          ? revealedState.len
          : restartState.len;
      if (text.length === 0 && displayedLen !== 0) {
        restart.value = {epoch: restartState.epoch + 1, len: 0};
      }
      if (streaming !== wasStreaming.value) {
        wasStreaming.value = streaming;
        const current = restart.value;
        if (!streaming && text.length > 0) {
          restart.value = {epoch: current.epoch + 1, len: text.length};
        }
      }
    },
    {flush: 'sync'},
  );

  // 减少动态效果时跳过渐进揭示；媒体查询变化会在流式过程中跟随（官方同）。
  const prefersReducedMotion = useMediaQuery(
    '(prefers-reduced-motion: reduce)',
  );

  // 动画帧时钟：只在流式中推进 `revealed`，且其计数只属于当前 restart epoch。
  let rafId: number | null = null;
  let lastTick = 0;
  let mounted = false;

  const shouldAnimate = (): boolean =>
    toValue(isStreaming) &&
    speed.value !== 'instant' &&
    !prefersReducedMotion.value;

  function tick(now: number): void {
    rafId = null;
    if (!mounted || !shouldAnimate()) return;
    if (now - lastTick >= tickMs.value) {
      lastTick = now;
      const restartState = restart.value;
      const target = toValue(targetText);
      const revealedState = revealed.value;
      const currentLen =
        revealedState.epoch === restartState.epoch
          ? revealedState.len
          : restartState.len;
      if (currentLen < target.length) {
        revealed.value = {
          epoch: restartState.epoch,
          len: Math.min(
            currentLen + CHARS_PER_TICK[speed.value],
            target.length,
          ),
        };
      }
    }
    if (mounted && shouldAnimate()) rafId = requestAnimationFrame(tick);
  }

  function stop(): void {
    if (rafId != null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function syncClock(): void {
    stop();
    if (
      mounted &&
      shouldAnimate() &&
      typeof requestAnimationFrame === 'function'
    ) {
      // Rebind the frame on a cadence/epoch change and keep the last tick
      // across pauses, just as the upstream animation effect does.
      rafId = requestAnimationFrame(tick);
    }
  }

  onMounted(() => {
    mounted = true;
    syncClock();
  });
  watch(
    [() => toValue(isStreaming), prefersReducedMotion, speed, tickMs, restart],
    syncClock,
    {flush: 'post'},
  );
  if (getCurrentScope() != null) {
    onScopeDispose(() => {
      mounted = false;
      stop();
    });
  }

  return computed<string>(() => {
    const target = toValue(targetText);
    if (
      !toValue(isStreaming) ||
      speed.value === 'instant' ||
      prefersReducedMotion.value
    ) {
      return target;
    }
    const revealedState = revealed.value;
    const restartState = restart.value;
    const displayedLen =
      revealedState.epoch === restartState.epoch
        ? revealedState.len
        : restartState.len;
    return target.slice(0, snapToGraphemeBoundary(target, displayedLen));
  });
}
