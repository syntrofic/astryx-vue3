// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file roles.test.ts
 * @input motion/{roles,roleValue,resolveMotion,themeTempo}.ts 移植
 * @output motion role 的注册/CSS 读写、主题 tempo 对 spring / duration 的缩放、
 *   fixed 角色不缩放、themeTempo 的边界
 */

import {afterEach, describe, expect, it} from 'vitest';
import {
  formatMotionRoleValue,
  listMotionRoles,
  motionRole,
  motionRoleIn,
  motionRoleOf,
  motionRoleVariable,
  parseCssEasing,
  parseMotionRoleValue,
  registerMotionTable,
  registerSpringRole,
  __resetMotionRolesForTest,
} from './roles';
import {resolveMotion, resolveSettleMs} from './resolveMotion';
import {themeReducesMotion} from './themeReducesMotion';
import {themeTempo} from './themeTempo';
import {registerSwitchTable, switchControl} from './uikit/switch';
import {springs} from './uikit/springs';

afterEach(() => {
  __resetMotionRolesForTest();
});

describe('motion role 值', () => {
  it('spring 的 CSS 形式是 SwiftUI 的「时长 bounce」', () => {
    expect(
      formatMotionRoleValue('spring', {duration: 0.5, bounce: 0.15}),
    ).toBe('0.5s 0.15');
    expect(formatMotionRoleValue('duration', 250)).toBe('250ms');
    expect(formatMotionRoleValue('curve', [0.42, 0, 0.58, 1])).toBe(
      'cubic-bezier(0.42, 0, 0.58, 1)',
    );
  });

  it('格式与解析互逆', () => {
    expect(
      parseMotionRoleValue('spring', '0.5s 0.15'),
    ).toEqual({duration: 0.5, bounce: 0.15});
    expect(parseMotionRoleValue('duration', '410ms')).toBe(410);
    expect(parseMotionRoleValue('duration', '0.41s')).toBeCloseTo(410, 6);
    expect(parseMotionRoleValue('curve', 'cubic-bezier(0.24, 1, 0.4, 1)')).toEqual(
      [0.24, 1, 0.4, 1],
    );
  });

  it('非法值返回 null', () => {
    expect(parseMotionRoleValue('spring', '')).toBeNull();
    expect(parseMotionRoleValue('spring', '1s 1')).toBeNull(); // bounce 1 不落定
    expect(parseMotionRoleValue('duration', 'fast')).toBeNull();
    expect(parseMotionRoleValue('curve', 'cubic-bezier(2, 0, 0, 1)')).toBeNull();
  });

  it('CSS easing 关键字', () => {
    expect(parseCssEasing('linear')).toEqual([0, 0, 1, 1]);
    expect(parseCssEasing('ease-in-out')).toEqual([0.42, 0, 0.58, 1]);
    expect(parseCssEasing('steps(2)')).toBeNull();
  });

  it('角色变量名是 kebab case 的 `--motion-` 路径', () => {
    expect(motionRoleVariable('springs.sheetDismissSwipe')).toBe(
      '--motion-springs-sheet-dismiss-swipe',
    );
  });
});

describe('registerMotionTable', () => {
  it('只注册列出的角色；其余值保持内部常量', () => {
    const table = {
      settle: {duration: 0.5, bounce: 0},
      notARole: {response: 0.3, dampingRatio: 1},
      stateChangeMs: 250,
      curves: {move: [0.24, 1, 0.4, 1] as const},
    };
    registerMotionTable('testTable', table, {
      roles: ['settle', 'stateChangeMs', 'curves.move'],
    });
    expect(motionRole('testTable.settle')?.kind).toBe('spring');
    expect(motionRole('testTable.stateChangeMs')?.kind).toBe('duration');
    expect(motionRole('testTable.curves.move')?.kind).toBe('curve');
    expect(motionRole('testTable.notARole')).toBeUndefined();
    // 叶子对象 → 角色
    expect(motionRoleOf(table.settle)?.id).toBe('testTable.settle');
    // 分组 + key → 角色（命名 duration 的唯一方式）
    expect(motionRoleIn(table, 'stateChangeMs')?.id).toBe(
      'testTable.stateChangeMs',
    );
    expect(motionRoleIn(table, 'notARole')).toBeUndefined();
  });

  it('同一张表重复注册是幂等的', () => {
    const table = {settle: {duration: 0.5, bounce: 0} as const};
    registerMotionTable('testTable', table, {roles: ['settle']});
    const before = listMotionRoles().length;
    registerMotionTable('testTable', table, {roles: ['settle']});
    expect(listMotionRoles().length).toBe(before);
  });

  it('非法表 id / 角色 id 抛错', () => {
    expect(() => registerMotionTable('Bad-Id', {}, {})).toThrow();
    expect(() =>
      registerSpringRole('notADottedPath', {duration: 0.5, bounce: 0}),
    ).toThrow();
  });
});

describe('主题 tempo（resolveMotion / themeTempo）', () => {
  function elementWithTempo(tempo: string | null): HTMLElement {
    const element = document.createElement('div');
    if (tempo != null) {
      element.style.setProperty('--_astryx-motion-tempo', tempo);
    }
    document.body.appendChild(element);
    return element;
  }

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('themeTempo：无元素 / 无值 / 非法值都是 1', () => {
    expect(themeTempo(null)).toBe(1);
    expect(themeTempo(elementWithTempo(null))).toBe(1);
    expect(themeTempo(elementWithTempo('0'))).toBe(1);
    expect(themeTempo(elementWithTempo('abc'))).toBe(1);
    expect(themeTempo(elementWithTempo('1.5'))).toBe(1.5);
  });

  it('spring 角色的时长按 tempo 拉伸、阻尼比不变', () => {
    const table = {
      settle: {duration: 0.5, bounce: 0.2} as const,
    };
    registerMotionTable('tempoTest', table, {roles: ['settle']});
    const element = elementWithTempo('1.5');
    const resolved = resolveMotion(element, table.settle) as {
      duration: number;
      bounce: number;
    };
    expect(resolved.duration).toBeCloseTo(0.75, 9);
    expect(resolved.bounce).toBe(0.2);
    // tempo = 1 时原样返回（同一对象）。
    const normal = elementWithTempo('1');
    expect(resolveMotion(normal, table.settle)).toBe(table.settle);
  });

  it('duration 角色按 tempo 缩放', () => {
    const table = {stateChangeMs: 250};
    registerMotionTable('tempoTest', table, {roles: ['stateChangeMs']});
    const element = elementWithTempo('2');
    expect(resolveMotion(element, table, 'stateChangeMs')).toBe(500);
  });

  it('curve 角色不缩放', () => {
    const table = {curves: {move: [0.24, 1, 0.4, 1] as const}};
    registerMotionTable('tempoTest', table, {roles: ['curves.move']});
    const element = elementWithTempo('2');
    expect(resolveMotion(element, table.curves.move)).toEqual([
      0.24, 1, 0.4, 1,
    ]);
  });

  it('fixed 角色（switchControl.tracking，跟手）保持实测值', () => {
    registerSwitchTable();
    const element = elementWithTempo('2');
    expect(resolveMotion(element, switchControl.tracking)).toBe(
      switchControl.tracking,
    );
  });

  it('非角色 spring 原样返回（调用点内联值仍可用）', () => {
    const inline = {duration: 0.3, bounce: 0.1} as const;
    registerSpringRole('springs.settle', springs.settle);
    const element = elementWithTempo('2');
    expect(resolveMotion(element, inline)).toBe(inline);
  });

  it('resolveSettleMs 随 tempo 变长', () => {
    registerMotionTable('tempoTest', {settle: springs.settle}, {
      roles: ['settle'],
    });
    const normal = elementWithTempo('1');
    const slow = elementWithTempo('2');
    const normalMs = resolveSettleMs(normal, springs.settle);
    const slowMs = resolveSettleMs(slow, springs.settle);
    expect(slowMs).toBeGreaterThan(normalMs * 1.5);
  });
});

describe('主题 Reduce Motion 标记', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('祖先带 data-astryx-reduced-motion 即为 true', () => {
    const root = document.createElement('div');
    const child = document.createElement('span');
    root.appendChild(child);
    document.body.appendChild(root);
    expect(themeReducesMotion(child)).toBe(false);
    root.setAttribute('data-astryx-reduced-motion', '');
    expect(themeReducesMotion(child)).toBe(true);
    expect(themeReducesMotion(null)).toBe(false);
  });
});
