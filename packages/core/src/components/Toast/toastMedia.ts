// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Toast/Toast.tsx（媒体表面决议）
//           + src/theme/invertedSurfaceSide.ts + src/hooks/mediaSide.ts
//           + src/utils/getNodeText.ts

/**
 * @file toastMedia.ts
 * @input 当前 Theme 的令牌、页面模式、是否处于 SSR/水合首帧
 * @output `useToastMediaMode`（官方 Toast 的「卡片表面明暗面」首帧决议）、
 *   `getContentText`（官方 getNodeText 的 Vue 投影）、`renderContentValue`
 * @position Toast 私有工具；把官方 MediaTheme/MediaDarkPage 依赖的纯色数学
 *   落在 Toast 目录内（未移植的测量型 hook 见 docs/parity/Toast.md）。
 *
 * 忠实保留的官方规则：
 * - 表面文字取「在表面填充色上对比度更高」的一侧（`pickInvertedSide`）；
 * - 主题未知/透明填充时退回页面模式：error 或 light 页面 → dark；
 * - 水合首帧（system 模式）用主题在 light 页面解析出的那一侧，避免服务端
 *   与客户端首帧不一致（官方 `isSchemeUnknown`）。
 *
 */

import {computed, h, inject, isVNode} from 'vue';
import type {ComputedRef} from 'vue';
import {useIsHydrating} from '../../composables';
import {resolveThemeTokens, useTheme, useThemeDefinition} from '../../theme';
import {ThemeContextKey} from '../../theme/useTheme';
import type {InvertedSurfaceToken, MediaSide} from '../../theme/invertedSurfaceSide';
import {invertedSideIn} from '../../theme/invertedSurfaceSide';
import type {ToastContent} from './Toast.types';

/**
 * 官方 `isRenderable`：`null`/`undefined`/布尔/空字符串不渲染。
 * 组件对象与 VNode 视为可渲染。
 */
export function isRenderableContent(value: ToastContent | unknown): boolean {
  if (value == null || typeof value === 'boolean') {
    return false;
  }
  if (typeof value === 'string') {
    return value.length > 0;
  }
  return true;
}

/**
 * 官方 `getNodeText` 的 Vue 投影：字符串/数字/数组/VNode 的 children 可读；
 * 组件内部渲染的文本（来自 props 而非 children）不可达，返回 ''。
 * 用于「纯文本 body 在 dispatch 时播报」与「是否需要渲染后二次播报」。
 */
export function getContentText(node: ToastContent | unknown): string {
  if (node == null || typeof node === 'boolean') {
    return '';
  }
  if (typeof node === 'string') {
    return node;
  }
  if (typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node
      .map(item => getContentText(item))
      .filter(Boolean)
      .join(' ');
  }
  if (isVNode(node)) {
    return getContentText(node.children);
  }
  return '';
}

/**
 * 把 prop 内容变成 render 函数可返回的值：
 * VNode 原样返回；组件对象 `h()`；字符串/数字直接返回（render 函数返回
 * 字符串会生成文本节点）。
 */
export function renderContentValue(value: ToastContent | unknown): unknown {
  if (value == null || typeof value === 'string' || typeof value === 'number') {
    return value;
  }
  if (isVNode(value) || Array.isArray(value)) {
    return value;
  }
  if (typeof value === 'function' || typeof value === 'object') {
    return h(value as never);
  }
  return null;
}

/**
 * 官方 Toast 的 MediaTheme 决议：返回 `'dark' | 'light'`（卡片文字取哪一面）。
 *
 * 对应官方：
 * ```
 * const {mode, tokens} = useTheme();
 * const fromTokens = invertedSideIn(tokens, surfaceToken);
 * const isSchemeUnknown = themeMode === 'system' && isHydrating;
 * const pageSide = isSchemeUnknown ? sides?.light : fromTokens;
 * const fallbackMediaMode = pageSide ?? (isError || mode === 'light' ? 'dark' : 'light');
 * ```
 */
export function useToastMediaMode(
  isError: ComputedRef<boolean> | (() => boolean),
): ComputedRef<{mode: MediaSide; darkPageSide: MediaSide | null; unknownTextSide: boolean}> {
  const theme = useTheme();
  const definition = useThemeDefinition();
  const isHydrating = useIsHydrating();
  const themeContext = inject(ThemeContextKey, null);
  const errorRef = typeof isError === 'function' ? computed(isError) : isError;

  return computed(() => {
    const surfaceToken: InvertedSurfaceToken = errorRef.value
      ? '--color-background-error-inverted'
      : '--color-background-inverted';
    const fromTokens = invertedSideIn(theme.tokens, surfaceToken);
    const themeMode = themeContext?.value?.mode ?? 'system';
    const isSchemeUnknown = themeMode === 'system' && isHydrating.value;
    const resolved = definition.value;
    const sides: Record<'light' | 'dark', MediaSide | null> | null =
      resolved == null
        ? null
        : {
            light: invertedSideIn(
              resolveThemeTokens(resolved, {mode: 'light'}),
              surfaceToken,
            ),
            dark: invertedSideIn(
              resolveThemeTokens(resolved, {mode: 'dark'}),
              surfaceToken,
            ),
          };
    const pageSide = isSchemeUnknown ? (sides?.light ?? null) : fromTokens;
    const mode = pageSide ?? (errorRef.value || theme.mode === 'light' ? 'dark' : 'light');
    const darkPageSide =
      isSchemeUnknown && sides?.dark != null && sides.dark !== mode ? sides.dark : null;
    const textSides = sides ?? (isSchemeUnknown ? {
      light: invertedSideIn(resolveThemeTokens(null, {mode: 'light'}), surfaceToken),
      dark: invertedSideIn(resolveThemeTokens(null, {mode: 'dark'}), surfaceToken),
    } : null);
    return {mode, darkPageSide, unknownTextSide: isSchemeUnknown && textSides != null && textSides.light !== textSides.dark};
  });
}
