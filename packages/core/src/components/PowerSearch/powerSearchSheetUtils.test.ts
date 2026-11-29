// 官方 powerSearchSheetUtils.ts 纯函数移植的单元测试（不挂载组件，与
// BottomSheet 底座状态无关）。数学逐行对照官方 nearestEditableIndex。
import {describe, expect, it} from 'vitest';
import {isSupportedOperator, nearestEditableIndex} from './powerSearchSheetUtils';
import type {PowerSearchFilter} from './PowerSearch.types';

function row(field: string, isReadOnly = false): PowerSearchFilter {
  return {
    field,
    operator: 'is_true',
    value: {type: 'empty'},
    ...(isReadOnly ? {isReadOnly: true} : {}),
  };
}

const EDITABLE = (filter: PowerSearchFilter): boolean => !filter.isReadOnly;

describe('powerSearchSheetUtils — isSupportedOperator', () => {
  it('官方：nested 是唯一例外，其余值类型都支持', () => {
    expect(
      isSupportedOperator({key: 'n', label: 'n', value: {type: 'nested'}}),
    ).toBe(false);
    expect(
      isSupportedOperator({key: 's', label: 's', value: {type: 'string'}}),
    ).toBe(true);
    expect(
      isSupportedOperator({
        key: 'e',
        label: 'e',
        value: {type: 'enum', values: []},
      }),
    ).toBe(true);
    expect(
      isSupportedOperator({key: 'x', label: 'x', value: {type: 'empty'}}),
    ).toBe(true);
  });
});

describe('powerSearchSheetUtils — nearestEditableIndex（官方数学）', () => {
  it('无可编辑行时返回 undefined', () => {
    expect(nearestEditableIndex([], 0, EDITABLE)).toBeUndefined();
    expect(
      nearestEditableIndex([row('a', true), row('b', true)], 0, EDITABLE),
    ).toBeUndefined();
  });

  it('删除中间行：落在被删位置（原来的下一行移上来，距离 0）', () => {
    // 原 [a, X, c] 删 X(1) 后新数组 [a(0), c(1)]：c 距 removedIndex=1 为 0。
    expect(nearestEditableIndex([row('a'), row('c')], 1, EDITABLE)).toBe(1);
  });

  it('删除末尾行：唯一最近候选是前一行', () => {
    // 原三行删 index 2 后 [a(0), b(1)]。
    expect(nearestEditableIndex([row('a'), row('b')], 2, EDITABLE)).toBe(1);
  });

  it('删除首行：候选只有后面的行', () => {
    expect(nearestEditableIndex([row('b'), row('c')], 0, EDITABLE)).toBe(0);
  });

  it('跳过只读行：最近的可编辑行可能跨过只读行', () => {
    // 原 [X, b(readonly), c] 删 X(0) 后新数组 [b(0,readonly), c(1,editable)]：
    // 候选只有 1 —— 焦点跨过只读行落在 c 上。
    const filters = [row('b', true), row('c')];
    expect(nearestEditableIndex(filters, 0, EDITABLE)).toBe(1);
  });

  it('官方平局规则：等距时优先 removedIndex 之后（>=）的候选', () => {
    // 新数组 [a(0,editable), b(1,readonly), c(2,editable)]，removedIndex=1：
    // 候选 0 与 2 距离都是 1 —— 平局取 2（被删位置之后的那个）。
    const filters = [row('a'), row('b', true), row('c')];
    expect(nearestEditableIndex(filters, 1, EDITABLE)).toBe(2);
  });

  it('平局规则的镜像不成立时保留先来者：之后的候选已占坑则不被之前的取代', () => {
    // 同上的数组但倒序 reduce 语义：候选 0 先占坑（before），候选 2 等距且
    // 在 removedIndex 之后 → 仍取 2（官方只偏向 after，不偏向 before）。
    const filters = [row('a'), row('b', true), row('c')];
    expect(nearestEditableIndex(filters, 1, EDITABLE)).toBe(2);
  });

  it('候选都在同一侧时取最近者', () => {
    // removedIndex=3（原末尾），剩余 [a(0), b(1), c(2)]：距离 3/2/1，取 c(2)。
    const filters = [row('a'), row('b'), row('c')];
    expect(nearestEditableIndex(filters, 3, EDITABLE)).toBe(2);
  });

  it('isRowButton 谓词参与过滤（官方签名）', () => {
    const filters = [row('a'), row('b'), row('c')];
    // 谓词只认 'c'：即使 a/b 非只读也不是候选。
    expect(
      nearestEditableIndex(filters, 0, filter => filter.field === 'c'),
    ).toBe(2);
  });

  it('默认谓词只排除只读行', () => {
    expect(nearestEditableIndex([row('a'), row('b', true)], 0)).toBe(0);
  });
});
