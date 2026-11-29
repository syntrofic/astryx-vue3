// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Collapsible.animatedLayout.test.ts
 * @input Collapsible 的 `animatedLayout` 接线（motion/animatedLayout +
 *   composables/useAnimatedLayout）
 * @output 传 handle 时：打开/关闭测量前后布局，之后的内容滑到新位置、内容自身
 *   现身/离场（负 end margin 让出空间）；不传 handle 时与官方默认一致（立即切换）
 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref, type Component} from 'vue';
import {mount} from '@vue/test-utils';
import Collapsible from './Collapsible.vue';
import {useAnimatedLayout} from '../../composables/useAnimatedLayout';

const originalRect = HTMLElement.prototype.getBoundingClientRect;
const openedHeight = 140;
const closedHeight = 40;
const contentHeight = 100;

function rect(top: number, height: number): DOMRect {
  return {
    x: 0,
    y: top,
    top,
    bottom: top + height,
    left: 0,
    right: 480,
    width: 480,
    height,
    toJSON: () => ({}),
  } as DOMRect;
}

/**
 * jsdom 的 rect mock 默认不含 CSS individual transform；真实浏览器的
 * getBoundingClientRect 包含 `translate`。animatedLayout 依赖这个视觉位置
 * 减去进行中的 glide，才能在旧动画未播完时连续重定向。
 */
function withTranslate(element: HTMLElement, base: DOMRect): DOMRect {
  const parts = element.style.translate.trim().split(/\s+/);
  const x = Number.parseFloat(parts[0] ?? '0') || 0;
  const y = Number.parseFloat(parts[1] ?? '0') || 0;
  if (x === 0 && y === 0) return base;
  return {
    ...base,
    x: base.x + x,
    y: base.y + y,
    top: base.top + y,
    bottom: base.bottom + y,
    left: base.left + x,
    right: base.right + x,
    toJSON: () => ({}),
  } as DOMRect;
}

/** 关闭后的布局：内容隐藏，或离场 hold 用负 end margin 让出了空间。 */
function isCollapsed(): boolean {
  const content = document.querySelector<HTMLElement>(
    '.astryx-collapsible-content',
  );
  if (content == null || content.getAttribute('data-open') !== 'open') {
    return true;
  }
  const margin = Number.parseFloat(
    content.style.getPropertyValue('margin-block-end'),
  );
  return Number.isFinite(margin) && margin < 0;
}

beforeEach(() => {
  document.body.innerHTML = '';
  HTMLElement.prototype.getBoundingClientRect = function (
    this: HTMLElement,
  ): DOMRect {
    let base: DOMRect;
    if (this.classList.contains('container')) {
      base = rect(0, 1000);
    } else if (this.classList.contains('astryx-collapsible-content')) {
      // 内容元素在离场 hold 期间仍在原地、仍有高度（负 end margin 只让之后的
      // 内容上移），关闭后（无 data-open）高度为 0。
      base = this.getAttribute('data-open') === 'open'
        ? rect(closedHeight, contentHeight)
        : rect(closedHeight, 0);
    } else if (this.classList.contains('astryx-collapsible-trigger')) {
      base = rect(0, closedHeight);
    } else if (this.classList.contains('astryx-collapsible')) {
      base = rect(0, isCollapsed() ? closedHeight : openedHeight);
    } else if (this.classList.contains('after')) {
      base = rect(isCollapsed() ? closedHeight : openedHeight, 30);
    } else {
      base = originalRect.call(this);
    }
    return withTranslate(this, base);
  };
});

afterEach(() => {
  HTMLElement.prototype.getBoundingClientRect = originalRect;
  document.body.innerHTML = '';
});

function mountWithLayout(): {
  wrapper: ReturnType<typeof mount>;
  trigger: () => HTMLButtonElement;
  after: () => HTMLElement;
  content: () => HTMLElement | null;
} {
  const Host = defineComponent({
    name: 'CollapsibleLayoutHost',
    setup() {
      const containerRef = ref<HTMLElement | null>(null);
      const animatedLayout = useAnimatedLayout({containerRef});
      return () =>
        h('div', {ref: containerRef, class: 'container'}, [
          h(
            Collapsible as Component,
            {
              animatedLayout,
              defaultIsOpen: true,
              trigger: 'Details',
            },
            {default: () => h('div', {class: 'body'}, 'Body')},
          ),
          h('div', {class: 'after'}, 'After'),
        ]);
    },
  });
  const wrapper = mount(Host, {attachTo: document.body});
  return {
    wrapper,
    trigger: () => document.body.querySelector('.astryx-collapsible-trigger')!,
    after: () => document.body.querySelector('.after')!,
    content: () =>
      document.body.querySelector<HTMLElement>('.astryx-collapsible-content'),
  };
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

describe('Collapsible — animatedLayout', () => {
  it('关闭：之后的内容从旧位置滑上来，内容留屏淡出并让出空间', async () => {
    const {trigger: triggerOf, after: afterOf, content} = mountWithLayout();
    await flush();
    expect(content()?.getAttribute('data-open')).toBe('open');

    triggerOf().click();
    await flush();

    // 离场：负 end margin = 内容高度，内容仍在 DOM（data-open 保持到退出结束）。
    expect(content()?.getAttribute('data-open')).toBe('open');
    expect(content()?.style.getPropertyValue('margin-block-end')).toBe('-100px');
    // 之后的内容先画回旧位置（向下，约 100px 起），再滑到新位置。
    await vi.waitFor(
      () => {
        const translate = afterOf().style.translate;
        expect(translate).toMatch(/0px \d+(\.\d+)?px/);
        const y = Number.parseFloat(translate.split(' ')[1] ?? '0');
        expect(y).toBeGreaterThan(50);
        expect(y).toBeLessThanOrEqual(100.001);
      },
      {timeout: 1000},
    );
    // 退出结束：内容隐藏、内联样式还原。
    await vi.waitFor(
      () => expect(content()?.getAttribute('data-open')).toBeNull(),
      {timeout: 2500},
    );
    await vi.waitFor(
      () => expect(content()?.style.getPropertyValue('margin-block-end')).toBe(''),
      {timeout: 1000},
    );
    await vi.waitFor(
      () => expect(afterOf().style.translate).toBe(''),
      {timeout: 2500, interval: 40},
    );
  });

  it('打开：之后的内容从旧位置滑下去，内容现身', async () => {
    const {trigger: triggerOf, after: afterOf, content} = mountWithLayout();
    await flush();
    triggerOf().click(); // 关
    await flush();
    await vi.waitFor(
      () => expect(content()?.getAttribute('data-open')).toBeNull(),
      {timeout: 2500},
    );
    // 本用例验普通打开，不验打断重定向；先等关闭 glide 落定，避免初始位移
    // 与未播完的关闭曲线相消（是否相消取决于真实时钟）。
    await vi.waitFor(
      () => expect(afterOf().style.translate).toBe(''),
      {timeout: 2500, interval: 40},
    );

    triggerOf().click(); // 开
    await flush();
    expect(content()?.getAttribute('data-open')).toBe('open');
    await vi.waitFor(
      () => {
        const translate = afterOf().style.translate;
        expect(translate).toMatch(/0px -\d+(\.\d+)?px/);
        const y = Number.parseFloat(translate.split(' ')[1] ?? '0');
        expect(y).toBeLessThan(-50);
      },
      {timeout: 1000},
    );
    // 落定后回到布局位置。
    await vi.waitFor(
      () => expect(afterOf().style.translate).toBe(''),
      {timeout: 2500, interval: 40},
    );
  });

  it('不传 handle：内容立即出现/消失，没有 FLIP 滑线', async () => {
    const Host = defineComponent({
      setup() {
        return () =>
          h('div', {class: 'container'}, [
            h(
              Collapsible as Component,
              {defaultIsOpen: true, trigger: 'Details'},
              {default: () => h('div', 'Body')},
            ),
            h('div', {class: 'after'}, 'After'),
          ]);
      },
    });
    mount(Host, {attachTo: document.body});
    await flush();
    document.body
      .querySelector<HTMLButtonElement>('.astryx-collapsible-trigger')
      ?.click();
    await flush();
    const content = document.body.querySelector<HTMLElement>(
      '.astryx-collapsible-content',
    );
    expect(content?.getAttribute('data-open')).toBeNull();
    expect(content?.style.getPropertyValue('margin-block-end')).toBe('');
    expect(document.body.querySelector<HTMLElement>('.after')?.style.translate).toBe(
      '',
    );
  });
});
