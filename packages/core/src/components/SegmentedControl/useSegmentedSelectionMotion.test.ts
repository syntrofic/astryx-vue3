// Copyright (c) Meta Platforms, Inc. and affiliates.
// SegmentedControl 选择滑动（useSegmentedSelectionMotion 动画子集）测试：
// 值变更 → lens 接管选中表面并按主题 transition 滑动 → 落定逐像素交还；
// Reduce Motion → 不接管（交给段自身 transition）；无旧选中项 → 不滑动。

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {h, nextTick, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import SegmentedControl from './SegmentedControl.vue';
import SegmentedControlItem from './SegmentedControlItem.vue';

const TRACK_HEIGHT = 32;
const SEGMENT_WIDTH = 90;
const SEGMENTS = ['grid', 'list', 'table'];

const rects = new WeakMap<Element, DOMRect>();
let wrapper: VueWrapper | null = null;

function rect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    toJSON: () => ({}),
  } as DOMRect;
}

function zeroRect(): DOMRect {
  return rect(0, 0, 0, 0);
}

function mountControl(props: Record<string, unknown> = {}) {
  wrapper = mount(SegmentedControl as Component, {
    props: {value: 'grid', label: 'View mode', ...props},
    slots: {
      default: () => [
        h(SegmentedControlItem as Component, {value: 'grid', label: 'Grid'}),
        h(SegmentedControlItem as Component, {value: 'list', label: 'List'}),
        h(SegmentedControlItem as Component, {value: 'table', label: 'Table'}),
      ],
    },
    attachTo: document.body,
  });
  return wrapper;
}

/** 布局替身：radiogroup 宽 300，三段的左/宽与官方 lens 几何输入一致。 */
function layout(w: VueWrapper): {track: HTMLElement; segments: HTMLElement[]} {
  const track = w.find('[role="radiogroup"]').element as HTMLElement;
  const segments = w.findAll('[role="radio"]').map(item => item.element as HTMLElement);
  rects.set(track, rect(0, 0, SEGMENTS.length * SEGMENT_WIDTH + 8, TRACK_HEIGHT));
  segments.forEach((segment, index) => {
    rects.set(segment, rect(4 + index * SEGMENT_WIDTH, 0, SEGMENT_WIDTH, TRACK_HEIGHT));
    // 主题 transition（jsdom 不加载 SFC 样式，测试内联等价声明）。
    segment.style.transitionDuration = '200ms';
    segment.style.transitionTimingFunction = 'cubic-bezier(0.24, 1, 0.4, 1)';
  });
  return {track, segments};
}

function lensVariable(track: HTMLElement, property: string): string {
  return track.style.getPropertyValue(`--_segmented-lens-${property}`);
}

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      return rects.get(this) ?? zeroRect();
    },
  );
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('useSegmentedSelectionMotion（动画子集）', () => {
  it('值变更：lens 接管选中表面，按主题时长滑动后交还', async () => {
    const w = mountControl({value: 'grid'});
    const {track, segments} = layout(w);
    const destination = segments[1] as HTMLElement;

    await w.setProps({value: 'list'});

    // lens 已就位：起点是旧选中段（grid 的 box），可见。
    expect(lensVariable(track, 'visibility')).toBe('visible');
    expect(lensVariable(track, 'left')).toBe('4px');
    expect(lensVariable(track, 'width')).toBe(`${SEGMENT_WIDTH}px`);
    // 目的段自绘表面被内联隐藏（主题规则不能再画一层）。
    expect(destination.style.getPropertyValue('background-color')).toBe(
      'transparent',
    );
    expect(destination.style.getPropertyPriority('background-color')).toBe(
      'important',
    );

    // 滑到目的段（98px）并交还：lens 变量清除、段表面恢复。
    await vi.waitFor(() => {
      expect(lensVariable(track, 'visibility')).toBe('');
    });
    expect(lensVariable(track, 'left')).toBe('');
    expect(destination.style.getPropertyValue('background-color')).toBe('');
    // 表面交还后两帧，段的 transition 恢复。
    await vi.waitFor(() => {
      expect(destination.style.transitionProperty).toBe('');
    });
  });

  it('滑动中再次变更：从呈现几何接续，不跳回起点', async () => {
    const w = mountControl({value: 'grid'});
    const {track} = layout(w);

    await w.setProps({value: 'list'});
    await new Promise(resolve => setTimeout(resolve, 60));
    await w.setProps({value: 'table'});

    // 仍在滑动：lens 可见且宽度是段宽（scale 未完成），不抛错。
    expect(lensVariable(track, 'visibility')).toBe('visible');
    const left = Number.parseFloat(lensVariable(track, 'left'));
    expect(Number.isFinite(left)).toBe(true);
    expect(left).toBeGreaterThan(4);
    expect(left).toBeLessThan(400);

    await vi.waitFor(() => {
      expect(lensVariable(track, 'visibility')).toBe('');
    });
  });

  it('Reduce Motion：不接管表面（交给段自身 transition）', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    const w = mountControl({value: 'grid'});
    const {track, segments} = layout(w);

    await w.setProps({value: 'list'});
    await nextTick();

    expect(lensVariable(track, 'visibility')).toBe('');
    expect(
      (segments[1] as HTMLElement).style.getPropertyValue('background-color'),
    ).toBe('');
  });

  it('目的值不在 DOM（无新段）：不滑动', async () => {
    const w = mountControl({value: 'grid'});
    const {track} = layout(w);

    await w.setProps({value: 'missing'});
    expect(lensVariable(track, 'visibility')).toBe('');
  });
});
