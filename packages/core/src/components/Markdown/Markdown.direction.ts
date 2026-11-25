// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Markdown/blockDirection.ts。
//
import {firstStrongDirection} from '../../i18n/firstStrongDirection';

export {firstStrongDirection, hasStrongRightToLeft} from '../../i18n/firstStrongDirection';

interface DirectionalNode {
  readonly type: string;
  readonly value?: unknown;
  readonly children?: ReadonlyArray<DirectionalNode>;
}

/**
 * 不计入方向的节点：图片、代码、数学、表格、分隔线、引用标记、扩展节点
 * （与官方 `SKIPPED_TYPES` 逐项一致）。
 */
const SKIPPED_TYPES = new Set([
  'image',
  'code',
  'math',
  'inlineMath',
  'table',
  'thematicBreak',
  'citation',
  'break',
  'extension',
]);

function nodeDirection(node: DirectionalNode): 'ltr' | 'rtl' | null {
  if (SKIPPED_TYPES.has(node.type)) {
    return null;
  }
  if (typeof node.value === 'string') {
    return firstStrongDirection(node.value);
  }
  for (const child of node.children ?? []) {
    const direction = nodeDirection(child);
    if (direction != null) {
      return direction;
    }
  }
  return null;
}

/** 一个 prose block 自身文本的方向（官方 `markdownBlockDirection`）。 */
export function markdownBlockDirection(
  node: DirectionalNode,
): 'ltr' | 'rtl' | undefined {
  return nodeDirection(node) ?? undefined;
}

/** provider 的方向，以及本块外层块的方向（官方 `BlockDirectionScope`）。 */
export interface BlockDirectionScope {
  readonly provider: 'ltr' | 'rtl';
  readonly around: 'ltr' | 'rtl';
}

/**
 * prose block / table cell 的 `dir`：块自身有方向就用它；否则只有在外层块与
 * provider 方向不同时才需要显式属性（官方 `blockDirection`）。
 */
export function blockDirection(
  node: DirectionalNode,
  scope: BlockDirectionScope | undefined,
): 'ltr' | 'rtl' | undefined {
  const own = markdownBlockDirection(node);
  if (own != null) {
    return own;
  }
  return scope != null && scope.around !== scope.provider
    ? scope.provider
    : undefined;
}

/** 引用/列表项内部块的方向作用域（官方 `innerDirectionScope`）。 */
export function innerDirectionScope(
  node: DirectionalNode,
  scope: BlockDirectionScope | undefined,
): BlockDirectionScope | undefined {
  if (scope == null) {
    return undefined;
  }
  return {
    provider: scope.provider,
    around: markdownBlockDirection(node) ?? scope.provider,
  };
}
