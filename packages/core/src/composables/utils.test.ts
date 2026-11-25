// Copyright (c) Meta Platforms, Inc. and affiliates.
// composables 测试：composeEventHandlers / getKey / nodeType 判定

import {describe, expect, it} from 'vitest';
import {composeEventHandlers} from './composeEventHandlers';
import {getKey} from './getKey';
import {
  isDialogShown,
  isDisplayedWhileClosed,
  isElement,
  isHTMLElement,
  isModalDialog,
  isShownAsPopover,
} from './nodeType';

describe('composeEventHandlers', () => {
  it('按参数顺序调用，任一 preventDefault 后跳过剩余', () => {
    const calls: string[] = [];
    const event = new Event('click', {cancelable: true});
    const composed = composeEventHandlers<Event>(
      () => {
        calls.push('first');
      },
      e => {
        calls.push('second');
        e.preventDefault();
      },
      () => {
        calls.push('third');
      },
    );
    composed(event);
    expect(calls).toEqual(['first', 'second']);
    expect(event.defaultPrevented).toBe(true);
  });

  it('没有 preventDefault 时全部执行，undefined handler 跳过', () => {
    const calls: string[] = [];
    const composed = composeEventHandlers<Event>(
      () => calls.push('a'),
      undefined,
      () => calls.push('b'),
    );
    composed(new Event('click'));
    expect(calls).toEqual(['a', 'b']);
  });
});

describe('getKey', () => {
  it('有 id 用 id 命名空间，否则 fallback 命名空间', () => {
    expect(getKey('abc', 'x')).toBe('id:abc');
    expect(getKey(42, 'x')).toBe('id:42');
    expect(getKey(null, 'x')).toBe('fallback:x');
    expect(getKey(undefined, () => 7)).toBe('fallback:7');
    // id 与 fallback 不会撞车
    expect(getKey('x', 'x')).not.toBe(getKey(null, 'x'));
  });
});

describe('nodeType', () => {
  it('isElement / isHTMLElement 区分 HTML 与 SVG', () => {
    const div = document.createElement('div');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    expect(isElement(div)).toBe(true);
    expect(isElement(null)).toBe(false);
    expect(isElement('div')).toBe(false);
    expect(isHTMLElement(div)).toBe(true);
    expect(isHTMLElement(svg)).toBe(false);
  });

  it('isModalDialog / isShownAsPopover 在无对应伪类的引擎安全返回 false', () => {
    const dialog = document.createElement('dialog');
    document.body.appendChild(dialog);
    expect(isModalDialog(dialog)).toBe(false);
    expect(isShownAsPopover(dialog)).toBe(false);
    expect(isDialogShown(dialog)).toBe(false);
    dialog.remove();
  });

  it('isDialogShown 对 open 的 dialog 为 true', () => {
    const dialog = document.createElement('dialog');
    dialog.open = true;
    document.body.appendChild(dialog);
    expect(isDialogShown(dialog)).toBe(true);
    expect(isDisplayedWhileClosed(dialog)).toBe(false);
    dialog.remove();
  });
});
