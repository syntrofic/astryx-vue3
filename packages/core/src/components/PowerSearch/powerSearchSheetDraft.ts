// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/PowerSearch/PowerSearchBottomSheet.tsx 的
// 纯函数部分（DraftEdit / hasSameFilters / removedFilters / replayDraftEdits）
//           + src/PowerSearch/powerSearchSheetUtils.ts 的 filterSignature

/**
 * @file powerSearchSheetDraft.ts
 * @input 打开 sheet 时的已提交 filters、draft 编辑日志
 * @output DraftEdit / filterSignature / hasSameFilters / removedFilters /
 *   replayDraftEdits
 * @position PowerSearch bottom-sheet 呈现的草稿纯逻辑；与 React 渲染无关，
 *   便于单测（官方同一批函数在 PowerSearchBottomSheet.tsx 顶部）。
 *
 * 语义：一次打开的 flow 编辑一份 draft；Done 时把编辑日志按顺序重放到
 * 「字段当前最新的 filters」上，每次回放都上报一条 change —— 这样受控父组件
 * 期间新增/重排的 filter 不会被覆盖。
 */

import type {
  PowerSearchChangeType,
  PowerSearchFilter,
} from './PowerSearch.types';

/** 一次草稿编辑：编辑前后的 draft、变更类型与在 draft 中的下标。 */
export interface DraftEdit {
  readonly before: ReadonlyArray<PowerSearchFilter>;
  readonly after: ReadonlyArray<PowerSearchFilter>;
  readonly changeType: PowerSearchChangeType;
  readonly index: number;
}

/** 稳定序列化（键排序），用于 filter 结构签名。 */
function stableSerialize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableSerialize).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map(key => `${JSON.stringify(key)}:${stableSerialize(record[key])}`)
    .join(',')}}`;
}

/** 官方 `filterSignature`：忽略键顺序的结构签名。 */
export function filterSignature(filter: PowerSearchFilter): string {
  return stableSerialize({
    field: filter.field,
    operator: filter.operator,
    value: filter.value,
    isReadOnly: filter.isReadOnly ?? false,
  });
}

/** 两份 filter 列表是否按相同顺序持有相同（结构相等的）filter。 */
export function hasSameFilters(
  a: ReadonlyArray<PowerSearchFilter>,
  b: ReadonlyArray<PowerSearchFilter>,
): boolean {
  return (
    a.length === b.length &&
    a.every(
      (filter, index) =>
        b[index] != null && filterSignature(filter) === filterSignature(b[index]!),
    )
  );
}

/** `before` 相对 `after` 多出来的 filters（按签名做多重集，保持 before 顺序）。 */
export function removedFilters(
  before: ReadonlyArray<PowerSearchFilter>,
  after: ReadonlyArray<PowerSearchFilter>,
): PowerSearchFilter[] {
  const remaining = new Map<string, number>();
  for (const filter of after) {
    const signature = filterSignature(filter);
    remaining.set(signature, (remaining.get(signature) ?? 0) + 1);
  }
  return before.filter(filter => {
    const signature = filterSignature(filter);
    const count = remaining.get(signature) ?? 0;
    if (count > 0) {
      remaining.set(signature, count - 1);
      return false;
    }
    return true;
  });
}

/**
 * 把 draft 的编辑重放到 `base`（字段最新的 filters），每步经 `report` 上报
 * 变更后的列表。add 追加；edit 替换第一个结构匹配的 filter；remove 按签名删除。
 * 目标已不在 base 中（父组件期间删掉了）的 edit/remove 跳过。
 */
export function replayDraftEdits(
  base: ReadonlyArray<PowerSearchFilter>,
  edits: ReadonlyArray<DraftEdit>,
  report: (
    filters: ReadonlyArray<PowerSearchFilter>,
    changeType: PowerSearchChangeType,
    index: number,
  ) => void,
): ReadonlyArray<PowerSearchFilter> {
  let current = base;
  for (const edit of edits) {
    if (edit.changeType === 'add') {
      const added = edit.after[edit.index];
      if (added == null) continue;
      current = [...current, added];
      report(current, 'add', current.length - 1);
    } else if (edit.changeType === 'edit') {
      const original = edit.before[edit.index];
      const updated = edit.after[edit.index];
      if (original == null || updated == null) continue;
      const signature = filterSignature(original);
      const index = current.findIndex(
        filter => filterSignature(filter) === signature,
      );
      if (index === -1) continue;
      current = current.map((filter, i) => (i === index ? updated : filter));
      report(current, 'edit', index);
    } else {
      const removed = removedFilters(edit.before, edit.after).map(
        filterSignature,
      );
      const indexes: number[] = [];
      for (const signature of removed) {
        const index = current.findIndex(
          (filter, i) =>
            !indexes.includes(i) && filterSignature(filter) === signature,
        );
        if (index !== -1) indexes.push(index);
      }
      if (indexes.length === 0) continue;
      current = current.filter((_, i) => !indexes.includes(i));
      report(current, 'remove', Math.min(...indexes));
    }
  }
  return current;
}
