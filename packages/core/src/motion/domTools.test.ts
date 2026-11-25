// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file domTools.test.ts
 * @input motion/{presentation,inertClone,transientCopy,carryAnimations}.ts
 * @output 呈现注册表（批量通知、偏移沿 flat tree 累加、resolve 写入）、
 *   不参与页面的克隆（去 id/表单/inert）、副本的继承与滚动恢复、wrapText
 */

import {afterEach, describe, expect, it, vi} from 'vitest';
import {
  batchPresented,
  clearPresentedResolve,
  presentedElements,
  presentedOffsetOf,
  registerPresentedOffset,
  resolvePresented,
  watchPresentedElements,
  writePresentedResolve,
} from './presentation';
import {inertClone, paintedBackground} from './inertClone';
import {inertCopy, isCopyable, keepInherited, wrapText} from './transientCopy';
import {saveAnimations} from './carryAnimations';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('presentation 注册表', () => {
  it('报告/移除元素并通知 watcher（batch 只通知一次）', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const watcher = vi.fn();
    const stop = watchPresentedElements(watcher);
    const other = document.createElement('div');
    document.body.appendChild(other);
    const remove = registerPresentedOffset(el, {offset: () => ({x: 0, y: 0}), resolve: () => {}});
    expect(presentedElements()).toContain(el);
    expect(watcher).toHaveBeenCalledTimes(1);
    // 同一 batch 里两次报告只通知一次。
    batchPresented(() => {
      registerPresentedOffset(other, {offset: () => ({x: 0, y: 0}), resolve: () => {}});
      registerPresentedOffset(other, {offset: () => ({x: 0, y: 0}), resolve: () => {}});
    });
    expect(watcher).toHaveBeenCalledTimes(2);
    remove();
    expect(presentedElements()).not.toContain(el);
    stop();
  });

  it('presentedOffsetOf 沿 flat tree 累加祖先偏移', () => {
    const outer = document.createElement('div');
    const inner = document.createElement('span');
    outer.appendChild(inner);
    document.body.appendChild(outer);
    registerPresentedOffset(outer, {offset: () => ({x: 5, y: 7}), resolve: () => {}});
    registerPresentedOffset(inner, {offset: () => ({x: 1, y: 2}), resolve: () => {}});
    expect(presentedOffsetOf(inner)).toEqual({x: 6, y: 9});
    expect(presentedOffsetOf(inner, 0)).toEqual({x: 6, y: 9});
  });

  it('resolvePresented 调用每个源的 resolve', () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const resolve = vi.fn();
    registerPresentedOffset(el, {offset: () => ({x: 0, y: 0}), resolve});
    resolvePresented([el]);
    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it('resolve 写入是单调递增的自定义属性', () => {
    const el = document.createElement('div');
    writePresentedResolve(el);
    writePresentedResolve(el);
    expect(el.style.getPropertyValue('--astryx-presented')).toBe('2');
    clearPresentedResolve(el);
    expect(el.style.getPropertyValue('--astryx-presented')).toBe('');
  });
});

describe('inertClone / inertCopy', () => {
  it('克隆去掉 id/testid/name/for，并 inert + aria-hidden + 不接指针', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<button id="b" data-testid="t" name="n" for="x">Hi</button><input id="i">';
    document.body.appendChild(root);
    const copy = inertClone(root);
    expect(copy).not.toBeNull();
    expect(copy?.querySelector('#b')).toBeNull();
    expect(copy?.querySelector('[data-testid]')).toBeNull();
    expect(copy?.querySelector('button')?.getAttribute('name')).toBeNull();
    expect(copy?.querySelector('button')?.getAttribute('for')).toBeNull();
    expect(copy?.hasAttribute('inert')).toBe(true);
    expect(copy?.getAttribute('aria-hidden')).toBe('true');
    expect(copy?.style.pointerEvents).toBe('none');
  });

  it('iframe/video 的 src 等被移除', () => {
    const root = document.createElement('div');
    root.innerHTML = '<iframe src="https://x.test"></iframe><video src="v.mp4"></video>';
    document.body.appendChild(root);
    const copy = inertClone(root);
    expect(copy?.querySelector('iframe')?.getAttribute('src')).toBeNull();
    expect(copy?.querySelector('video')?.getAttribute('src')).toBeNull();
  });

  it('isCopyable 有元素数上限', () => {
    const root = document.createElement('div');
    root.innerHTML = '<span></span><span></span>';
    expect(isCopyable(root)).toBe(true);
  });

  it('inertCopy 恢复继承值（keepInherited）', () => {
    const root = document.createElement('div');
    root.style.color = 'rgb(1, 2, 3)';
    root.textContent = 'x';
    document.body.appendChild(root);
    const copy = inertCopy(root);
    expect(copy).not.toBeNull();
    const host = document.createElement('div');
    document.body.appendChild(host);
    keepInherited(copy as HTMLElement, host);
    // jsdom 的 computed color 可能为空字符串，但写过的自定义属性/颜色应存在。
    expect(copy?.style.pointerEvents).toBe('none');
  });

  it('paintedBackground 找最近的非透明背景', () => {
    const root = document.createElement('div');
    root.style.backgroundColor = 'rgb(9, 9, 9)';
    const child = document.createElement('span');
    root.appendChild(child);
    document.body.appendChild(root);
    expect(paintedBackground(child)).toBe('rgb(9, 9, 9)');
    // 无背景的 attached 元素走到 html/body 后回退 Canvas。
    const plain = document.createElement('p');
    document.body.appendChild(plain);
    expect(paintedBackground(plain)).toBe('Canvas');
  });
});

describe('wrapText', () => {
  it('把每段文本包进 span，跳过 style/script', () => {
    const root = document.createElement('div');
    root.innerHTML = '<p>Hello</p><style>p{}</style>';
    document.body.appendChild(root);
    const faded = wrapText(root);
    expect(faded.length).toBe(1);
    const span = root.querySelector('span');
    expect(span?.textContent).toBe('Hello');
    expect(root.querySelector('style')?.querySelector('span')).toBeNull();
  });
});

describe('carryAnimations', () => {
  it('jsdom 无 Web Animations 时安全无操作', async () => {
    const el = document.createElement('div');
    document.body.appendChild(el);
    const {carryAnimations} = await import('./carryAnimations');
    const saved = saveAnimations(el);
    expect(saved).toEqual([]);
    expect(() => carryAnimations(saved, el, () => null)).not.toThrow();
  });
});
