// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file animatedLayout.test.ts
 * @input motion/animatedLayout.ts 的核心子集
 * @output measureBefore/animate 的 FLIP 滑动、playLayoutChange 的现身、
 *   holdLayoutExit 的「留屏 + 让出空间」、releaseLayoutExit 的还原、
 *   applyLayoutChangeTransition 的内联时长/曲线
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {animatorFor} from './animator';
import {
  applyLayoutChangeTransition,
  createAnimatedLayout,
  holdLayoutEdge,
  holdLayoutExit,
  holdLayoutSwap,
  layoutStartFor,
  playLayoutChange,
  releaseLayoutExit,
  reportLayoutChange,
} from './animatedLayout';

interface Box {
  top: number;
  height: number;
}

const layout = new WeakMap<Element, Box>();
const originalRect = HTMLElement.prototype.getBoundingClientRect;

function rect(top: number, height: number): DOMRect {
  return {
    x: 0,
    y: top,
    top,
    bottom: top + height,
    left: 0,
    right: 320,
    width: 320,
    height,
    toJSON: () => ({}),
  } as DOMRect;
}

beforeEach(() => {
  document.body.innerHTML = '';
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const box = layout.get(this);
    return box == null ? originalRect.call(this) : rect(box.top, box.height);
  };
});

afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = originalRect;
  document.body.innerHTML = '';
});

function build(): {
  container: HTMLElement;
  content: HTMLElement;
  sibling: HTMLElement;
  handle: ReturnType<typeof createAnimatedLayout>;
} {
  const container = document.createElement('div');
  const content = document.createElement('div');
  const sibling = document.createElement('div');
  container.append(content, sibling);
  document.body.appendChild(container);
  // 容器的可见带不影响本子集：容器 1000px 高。
  layout.set(container, {top: 0, height: 1000});
  layout.set(content, {top: 0, height: 100});
  layout.set(sibling, {top: 100, height: 40});
  void content;
  void sibling;
  return {
    container,
    content,
    sibling,
    handle: createAnimatedLayout(() => container),
  };
}

describe('reportLayoutChange / animate（FLIP 滑动）', () => {
  it('内容变高时，之后的内容从旧位置滑到新位置', async () => {
    const {content, sibling, handle} = build();
    let time = performance.now();
    let frameCallback: ((frame?: number) => void) | undefined;
    const animator = animatorFor(sibling, {
      now: () => time,
      requestFrame: callback => {
        frameCallback = callback;
      },
    });
    const change = reportLayoutChange(handle, () => content);
    change.measureBefore();
    // 内容 100 → 200：兄弟元素下移 100。
    layout.set(content, {top: 0, height: 200});
    layout.set(sibling, {top: 200, height: 40});
    expect(change.animate()).toBe(true);
    await Promise.resolve();
    // 起始 translate 把兄弟画回旧位置（向下移动 → 负 y，从 -100 开始）。
    expect(animator.get('y')).toBeLessThan(-99);
    expect(animator.get('y')).toBeGreaterThan(-101);
    // 落定后回到布局位置（恒等值被移除）。
    for (let frame = 0; frame < 120 && frameCallback; frame += 1) {
      time += 1000 / 60;
      const callback = frameCallback;
      frameCallback = undefined;
      callback(time);
    }
    expect(frameCallback).toBeUndefined();
    expect(Math.abs(animator.get('y'))).toBeLessThan(0.5);
    expect(sibling.style.translate).toBe('');
  });

  it('位移小于 0.5px 不播', () => {
    const {content, sibling, handle} = build();
    const change = reportLayoutChange(handle, () => content);
    change.measureBefore();
    layout.set(content, {top: 0, height: 100.2});
    layout.set(sibling, {top: 100.2, height: 40});
    expect(change.animate()).toBe(true);
    expect(sibling.style.translate).toBe('');
  });

  it('未 measureBefore 的 animate 返回 false（外部直接改状态）', () => {
    const {content, handle} = build();
    const change = reportLayoutChange(handle, () => content);
    expect(change.animate()).toBe(false);
  });

  it('无 handle 时什么也不做', () => {
    const {content} = build();
    const change = reportLayoutChange(null, () => content);
    change.measureBefore();
    expect(change.animate()).toBe(false);
  });
});

describe('playLayoutChange（变化元素现身）', () => {
  it('内容现身时从透明/裁切揭示（jsdom 无 WAAPI → opacity 路径）', async () => {
    const {content, handle} = build();
    playLayoutChange(handle, content);
    await vi.waitFor(
      () => {
        const opacity = content.style.opacity;
        expect(opacity !== '' && Number(opacity) < 1).toBe(true);
      },
      {timeout: 1000},
    );
    // 落定后 opacity 回恒等（移除内联）。
    await vi.waitFor(() => expect(content.style.opacity).toBe(''), {
      timeout: 2000,
      interval: 40,
    });
  });

  it('无 handle 不播', () => {
    const {content} = build();
    playLayoutChange(null, content);
    expect(content.style.opacity).toBe('');
  });
});

describe('holdLayoutExit / releaseLayoutExit', () => {
  it('离场元素留在屏幕上但立即让出空间，结束后回调，release 还原', async () => {
    const {content, sibling, handle} = build();
    // 负 end margin 让之后的内容上移（jsdom 不做布局，这里模拟）。
    sibling.getBoundingClientRect = () =>
      rect(
        Number.parseFloat(content.style.getPropertyValue('margin-block-end')) < 0
          ? 0
          : 100,
        40,
      );
    const change = reportLayoutChange(handle, () => content);
    change.measureBefore();
    layout.set(content, {top: 0, height: 0});
    layout.set(sibling, {top: 0, height: 40});
    change.animate();
    const done = vi.fn();
    expect(holdLayoutExit(handle, content, done)).toBe(true);
    // 让出空间：负的 block-end margin 等于元素高度。
    expect(content.style.getPropertyValue('margin-block-end')).toBe('-100px');
    expect(content.style.getPropertyValue('pointer-events')).toBe('none');
    expect(content.hasAttribute('inert')).toBe(true);
    await vi.waitFor(() => expect(done).toHaveBeenCalled(), {timeout: 2000});
    releaseLayoutExit(content);
    expect(content.style.getPropertyValue('margin-block-end')).toBe('');
    expect(content.style.getPropertyValue('pointer-events')).toBe('');
    expect(content.hasAttribute('inert')).toBe(false);
    expect(content.style.opacity).toBe('');
  });

  it('没有 handle / 未测量的元素返回 false（组件自己隐藏）', () => {
    const {container, content, handle} = build();
    const change = reportLayoutChange(handle, () => content);
    change.measureBefore();
    layout.set(content, {top: 0, height: 0});
    change.animate();
    expect(holdLayoutExit(null, content, () => {})).toBe(false);
    // 同一区域里没被测量的元素。
    const other = document.createElement('div');
    container.appendChild(other);
    layout.set(other, {top: 0, height: 40});
    expect(holdLayoutExit(handle, other, () => {})).toBe(false);
    expect(content.style.getPropertyValue('margin-block-end')).toBe('');
  });
});

describe('applyLayoutChangeTransition', () => {
  it('有 handle：chevron 用 glide 的时长与曲线', () => {
    const {content, container} = build();
    const chevron = document.createElement('span');
    container.appendChild(chevron);
    layout.set(chevron, {top: 0, height: 16});
    const handle = createAnimatedLayout(() => container);
    applyLayoutChangeTransition(handle, chevron);
    expect(chevron.style.getPropertyValue('transition-duration')).toBe('410ms');
    expect(chevron.style.getPropertyValue('transition-timing-function')).toContain(
      'cubic-bezier',
    );
  });

  it('无 handle：清掉内联值，让组件自己的 transition 生效', () => {
    const {content} = build();
    content.style.setProperty('transition-duration', '99ms');
    applyLayoutChangeTransition(null, content);
    expect(content.style.getPropertyValue('transition-duration')).toBe('');
    expect(content.style.getPropertyValue('transition-timing-function')).toBe('');
  });
});

describe('holdLayoutExit 的 margin 校正', () => {
  it('grid/flex row 这类让不出空间的布局返回 false 并还原内联样式', () => {
    const {content, sibling, handle} = build();
    // 之后的内容不随负 margin 上移：模拟 grid 轨道里的项。
    layout.set(sibling, {top: 100, height: 40});
    const change = reportLayoutChange(handle, () => content);
    change.measureBefore();
    layout.set(content, {top: 0, height: 0});
    change.animate();
    const done = vi.fn();
    expect(holdLayoutExit(handle, content, done)).toBe(false);
    expect(done).not.toHaveBeenCalled();
    expect(content.style.getPropertyValue('margin-block-end')).toBe('');
    expect(content.hasAttribute('inert')).toBe(false);
  });
});

describe('layoutStartFor / swap / edge', () => {
  it('layoutStartFor 读文档 timeline 的当前时间', () => {
    expect(layoutStartFor(document)).toBe(0);
  });

  it('无 WAAPI（jsdom）时 holdLayoutSwap 为 null', () => {
    const {content, handle} = build();
    expect(holdLayoutSwap(handle, content)).toBeNull();
  });

  it('holdLayoutEdge 无元素为 null；有元素时记录范围并对 swap 判空', () => {
    const {content, handle} = build();
    expect(holdLayoutEdge(handle, null)).toBeNull();
    const hold = holdLayoutEdge(handle, content, {edge: 'block-start'});
    expect(hold).not.toBeNull();
    expect(hold?.element).toBe(content);
    expect(hold?.extent).toBe(100);
    expect(hold?.swap).toBeNull();
  });
});
