// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Carousel.test.ts
 * @output Carousel 的 SSR 结构 + aria（region / slide 语义 / 滚动区 tab stop）+
 *   data-* 反射 + 导航按钮行为 + wheel 映射 + snap paging 值 + imperative handle
 * @position 契约 §7；重点锁定 APG carousel 语义与按钮可用性。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Carousel`
 */

import {describe, expect, it, vi} from 'vitest';
import {
  createSSRApp,
  defineComponent,
  Fragment,
  h,
  nextTick,
  ref,
  type Component,
  type VNode,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Carousel from './Carousel.vue';
import {makeSnapPaging} from './snapPagingValue';
import {useSnapPaging} from './useSnapPaging';
import type {CarouselHandle} from './Carousel.types';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(
  props: Record<string, unknown> = {},
  slots?: Record<string, () => unknown>,
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Carousel as Component, props, slots as never),
  });
  return stripComments(await renderToString(app));
}

function twoSlides(): VNode[] {
  return [h('div', 'Slide A'), h('div', 'Slide B')];
}

async function mountCarousel(
  props: Record<string, unknown> = {},
  slides: () => VNode[] = twoSlides,
) {
  const wrapper = mount(Carousel as Component, {
    props,
    slots: {default: slides},
  });
  // mounted 后 overlay 的 v-if 需要一次渲染提交才落 DOM。
  await nextTick();
  return wrapper;
}

type ScrollMetrics = {
  scrollWidth?: number;
  clientWidth?: number;
  scrollLeft?: number;
};

/** jsdom 不做布局：手工写 scroll 尺寸并广播 scroll 事件触发测量。 */
function setScrollMetrics(el: HTMLElement, metrics: ScrollMetrics): void {
  if (metrics.scrollWidth !== undefined) {
    Object.defineProperty(el, 'scrollWidth', {configurable: true, value: metrics.scrollWidth});
  }
  if (metrics.clientWidth !== undefined) {
    Object.defineProperty(el, 'clientWidth', {configurable: true, value: metrics.clientWidth});
  }
  if (metrics.scrollLeft !== undefined) {
    Object.defineProperty(el, 'scrollLeft', {
      configurable: true,
      writable: true,
      value: metrics.scrollLeft,
    });
  }
  el.dispatchEvent(new Event('scroll'));
}

function stubScrollMethods(el: HTMLElement): {scrollBy: ReturnType<typeof vi.fn>; scrollTo: ReturnType<typeof vi.fn>} {
  const scrollBy = vi.fn();
  const scrollTo = vi.fn();
  (el as unknown as {scrollBy: unknown}).scrollBy = scrollBy;
  (el as unknown as {scrollTo: unknown}).scrollTo = scrollTo;
  return {scrollBy, scrollTo};
}

type MountedCarousel = Awaited<ReturnType<typeof mountCarousel>>;

function scrollerOf(wrapper: MountedCarousel): HTMLElement {
  return wrapper.get('.astryx-carousel-scroller').element as HTMLElement;
}

function navButtons(wrapper: MountedCarousel) {
  return wrapper.findAll('button.astryx-button');
}

describe('Carousel — SSR 结构与 APG 语义', () => {
  it('根 region + aria-roledescription=carousel + 默认 aria-label', async () => {
    const html = await renderSsr({}, {default: twoSlides});
    expect(html).toContain('class="astryx-carousel"');
    expect(html).toContain('role="region"');
    expect(html).toContain('aria-label="Carousel"');
    expect(html).toContain('aria-roledescription="carousel"');
  });

  it('自定义 aria-label 落到 region 与滚动区 group', async () => {
    const html = await renderSsr({'aria-label': 'Featured products'}, {default: twoSlides});
    const matches = html.match(/aria-label="Featured products"/g) ?? [];
    expect(matches.length).toBe(2);
  });

  it('label 优先命名 region 和滚动区，不透传为无效 HTML 属性', async () => {
    const html = await renderSsr({label: 'Team members', 'aria-label': 'Legacy'}, {default: twoSlides});
    expect(html.match(/aria-label="Team members"/g)).toHaveLength(2);
    expect(html).not.toContain('Legacy');
    expect(html).not.toContain(' label=');
  });

  it('滚动区：role=group、focus owner 标记、tabindex=-1（SSR 无溢出）', async () => {
    const html = await renderSsr({}, {default: twoSlides});
    expect(html).toContain('class="astryx-carousel-scroller');
    expect(html).toContain('role="group"');
    expect(html).toContain('data-astryx-focus-owner');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('data-gap="1"');
    expect(html).toContain('data-edge-fade="edge-fade"');
    expect(html).not.toContain('data-snap');
    expect(html).not.toContain('data-padding');
  });

  it('每个 slide 是 named group：role=group + aria-roledescription=slide + Slide N of M', async () => {
    const html = await renderSsr({}, {default: twoSlides});
    expect(html).toContain('aria-roledescription="slide"');
    expect(html).toContain('aria-label="Slide 1 of 2"');
    expect(html).toContain('aria-label="Slide 2 of 2"');
  });

  it('hasSnap / padding / gap 反射为 data-*', async () => {
    const html = await renderSsr({hasSnap: true, padding: 2, gap: 0.5}, {default: twoSlides});
    expect(html).toContain('data-snap="snap"');
    expect(html).toContain('data-padding="2"');
    expect(html).toContain('data-gap="0.5"');
  });

  it('hasEdgeFade=false 时不输出 data-edge-fade', async () => {
    const html = await renderSsr({hasEdgeFade: false}, {default: twoSlides});
    expect(html).not.toContain('data-edge-fade');
  });

  it('hasButtons=true 的 SSR 只输出 Layer 的 <template> 哨兵；false 时没有', async () => {
    const withButtons = await renderSsr({}, {default: twoSlides});
    expect(withButtons).toContain('<template>');
    const withoutButtons = await renderSsr({hasButtons: false}, {default: twoSlides});
    expect(withoutButtons).not.toContain('<template>');
  });

  it('children 归一化：丢弃 null / 注释、展开 Fragment', async () => {
    const html = await renderSsr(
      {},
      {
        default: () => [
          h('div', 'A'),
          null as unknown as VNode,
          h(Fragment, null, [h('div', 'B')]),
        ],
      },
    );
    expect(html.match(/aria-roledescription="slide"/g)?.length).toBe(2);
  });
});

describe('Carousel — 客户端溢出与导航按钮', () => {
  it('首次布局直接显示可滚动方向，边缘真正变化后恢复渐变', async () => {
    let deliver!: (entries: ResizeObserverEntry[]) => void;
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: typeof deliver) { deliver = callback; }
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    let wrapper: MountedCarousel | undefined;
    try {
      wrapper = await mountCarousel();
      const scroller = scrollerOf(wrapper);
      Object.defineProperties(scroller, {
        scrollWidth: {configurable: true, value: 300},
        clientWidth: {configurable: true, value: 100},
      });
      const pill = '.astryx-carousel__button-pill--unfaded';
      expect(wrapper.findAll(pill)).toHaveLength(0);
      deliver([scroller, ...scroller.children].map(target => ({target}) as ResizeObserverEntry));
      await Promise.resolve();
      await nextTick();
      expect(wrapper.findAll(`${pill} > .astryx-button`)).toHaveLength(2);
      expect(navButtons(wrapper)[1]!.attributes('aria-disabled')).not.toBe('true');
      setScrollMetrics(scroller, {scrollLeft: 1});
      await nextTick();
      expect(wrapper.findAll(pill)).toHaveLength(2);
      setScrollMetrics(scroller, {scrollLeft: 100});
      await nextTick();
      expect(wrapper.findAll(pill)).toHaveLength(0);
    } finally {
      wrapper?.unmount();
      vi.unstubAllGlobals();
    }
  });

  it('父组件更新插槽时同步更新内容与读屏编号', async () => {
    const count = ref(2);
    const wrapper = mount({
      render() {
        const items = Array.from({length: count.value}, (_, i) => h('div', String(i)));
        return h(Carousel, {hasButtons: false}, {default: () => items});
      },
    });
    const slides = () => wrapper.findAll('[aria-roledescription="slide"]');
    expect(slides()).toHaveLength(2);
    count.value = 3;
    await nextTick();
    expect(slides().map(slide => slide.attributes('aria-label'))).toEqual([
      'Slide 1 of 3', 'Slide 2 of 3', 'Slide 3 of 3',
    ]);
    expect(slides()[2]?.text()).toBe('2');
    wrapper.unmount();
  });

  it('RTL 下尾端是负方向，到达边缘后焦点回到滚动区', async () => {
    const wrapper = mount(Carousel as Component, {
      attachTo: document.body,
      slots: {default: twoSlides},
    });
    try {
      await nextTick();
      const scroller = scrollerOf(wrapper);
      scroller.style.direction = 'rtl';
      const {scrollBy} = stubScrollMethods(scroller);
      setScrollMetrics(scroller, {scrollWidth: 300, clientWidth: 100, scrollLeft: 0});
      await nextTick();
      const next = navButtons(wrapper)[1]!.element as HTMLButtonElement;
      next.focus();
      expect(document.activeElement).toBe(next);
      next.click();
      expect(scrollBy).toHaveBeenCalledWith({left: -100, behavior: 'smooth'});
      setScrollMetrics(scroller, {scrollLeft: -200});
      await nextTick();
      expect(next.getAttribute('aria-disabled')).toBe('true');
      expect(document.activeElement).toBe(scroller);
    } finally {
      wrapper.unmount();
    }
  });

  it('无溢出时按钮禁用、滚动区不进 Tab 序', async () => {
    const wrapper = await mountCarousel();
    const scroller = scrollerOf(wrapper);
    expect(scroller.getAttribute('tabindex')).toBe('-1');
    const buttons = navButtons(wrapper);
    expect(buttons.length).toBe(2);
    expect(buttons[0]?.attributes('aria-disabled')).toBe('true');
    expect(buttons[1]?.attributes('aria-disabled')).toBe('true');
    expect(wrapper.find('.astryx-carousel__overlay').exists()).toBe(true);
  });

  it('溢出后滚动区 tabindex=0，尾部按钮可用，首部按钮禁用', async () => {
    const wrapper = await mountCarousel();
    const scroller = scrollerOf(wrapper);
    setScrollMetrics(scroller, {scrollWidth: 300, clientWidth: 100, scrollLeft: 0});
    await nextTick();

    expect(scroller.getAttribute('tabindex')).toBe('0');
    const buttons = navButtons(wrapper);
    expect(buttons[0]?.attributes('aria-disabled')).toBe('true');
    expect(buttons[1]?.attributes('aria-disabled')).toBeUndefined();
  });

  it('按钮 aria-label 来自 i18n 英文回退：Scroll left / Scroll right', async () => {
    const wrapper = await mountCarousel();
    const buttons = navButtons(wrapper);
    expect(buttons[0]?.attributes('aria-label')).toBe('Scroll left');
    expect(buttons[1]?.attributes('aria-label')).toBe('Scroll right');
  });

  it('下一个按钮按视口宽度滚动（smooth / Reduced Motion → auto）', async () => {
    const wrapper = await mountCarousel();
    const scroller = scrollerOf(wrapper);
    const {scrollBy} = stubScrollMethods(scroller);
    Object.defineProperty(scroller.firstElementChild as HTMLElement, 'offsetWidth', {
      configurable: true,
      value: 40,
    });
    setScrollMetrics(scroller, {scrollWidth: 300, clientWidth: 100, scrollLeft: 0});
    await nextTick();

    await navButtons(wrapper)[1]?.trigger('click');
    expect(scrollBy).toHaveBeenCalledTimes(1);
    expect(scrollBy.mock.calls[0]?.[0]).toEqual({left: 80, behavior: 'smooth'});
  });

  it('hasLoop：溢出时两端按钮都可用（不受箭头端约束）', async () => {
    const wrapper = await mountCarousel({hasLoop: true});
    const scroller = scrollerOf(wrapper);
    setScrollMetrics(scroller, {scrollWidth: 300, clientWidth: 100, scrollLeft: 100});
    await nextTick();
    const buttons = navButtons(wrapper);
    expect(buttons[0]?.attributes('aria-disabled')).toBeUndefined();
    expect(buttons[1]?.attributes('aria-disabled')).toBeUndefined();
  });

  it('Shift + wheel 映射为横向滚动；普通 wheel 不拦截', async () => {
    const wrapper = await mountCarousel();
    const scroller = scrollerOf(wrapper);
    const {scrollBy} = stubScrollMethods(scroller);
    setScrollMetrics(scroller, {scrollWidth: 300, clientWidth: 100, scrollLeft: 0});
    await nextTick();

    scroller.dispatchEvent(
      new WheelEvent('wheel', {deltaY: 40, shiftKey: true, bubbles: true, cancelable: true}),
    );
    expect(scrollBy).toHaveBeenCalledWith({left: 40, behavior: 'auto'});

    scrollBy.mockClear();
    scroller.dispatchEvent(new WheelEvent('wheel', {deltaY: 40, bubbles: true, cancelable: true}));
    expect(scrollBy).not.toHaveBeenCalled();
  });
});

describe('Carousel — imperative handle (defineExpose)', () => {
  it('暴露 scrollNext / scrollPrev / scrollTo / canScroll*', async () => {
    const wrapper = await mountCarousel();
    const handle = wrapper.vm as unknown as CarouselHandle;
    expect(typeof handle.scrollNext).toBe('function');
    expect(typeof handle.scrollPrev).toBe('function');
    expect(typeof handle.scrollTo).toBe('function');
    expect(handle.canScrollNext()).toBe(false);
    expect(handle.canScrollPrev()).toBe(false);
  });

  it('scrollTo(index) 把目标项对齐到起始边（clamp 到合法范围）', async () => {
    const wrapper = await mountCarousel();
    const scroller = scrollerOf(wrapper);
    const {scrollBy} = stubScrollMethods(scroller);
    const target = scroller.children[1] as HTMLElement;
    (scroller as unknown as {getBoundingClientRect: () => DOMRect}).getBoundingClientRect = () =>
      ({left: 0, right: 100, top: 0, bottom: 10, width: 100, height: 10, x: 0, y: 0, toJSON: () => ({})}) as DOMRect;
    (target as unknown as {getBoundingClientRect: () => DOMRect}).getBoundingClientRect = () =>
      ({left: 120, right: 160, top: 0, bottom: 10, width: 40, height: 10, x: 120, y: 0, toJSON: () => ({})}) as DOMRect;

    (wrapper.vm as unknown as CarouselHandle).scrollTo(99);
    expect(scrollBy).toHaveBeenCalledWith({left: 120, behavior: 'smooth'});
  });

  it('handleRef prop 在挂载/卸载时回调', async () => {
    const handleRef = vi.fn<(handle: CarouselHandle | null) => void>();
    const wrapper = await mountCarousel({handleRef});
    expect(handleRef).toHaveBeenCalledTimes(1);
    expect(typeof handleRef.mock.calls[0]?.[0]?.scrollNext).toBe('function');
    wrapper.unmount();
    expect(handleRef).toHaveBeenCalledWith(null);
  });
});

describe('Carousel — SnapPaging 值', () => {
  it('响应式分页值保持身份，替换实例不中断当前分页；重新启用时挂载新实例', async () => {
    const detach = vi.fn();
    const attach = vi.fn(() => ({detach, move: vi.fn(), moveHeld: vi.fn()}));
    const detachReplacement = vi.fn();
    const replacement = vi.fn(() => ({detach: detachReplacement, move: vi.fn(), moveHeld: vi.fn()}));
    const paging = ref<ReturnType<typeof makeSnapPaging> | boolean>(makeSnapPaging(attach));
    const wrapper = mount({
      render: () => h(Carousel, {hasSnap: paging.value, hasButtons: false}, {default: twoSlides}),
    });
    await nextTick();
    expect(attach).toHaveBeenCalledTimes(1);
    const next = makeSnapPaging(replacement);
    paging.value = next;
    await nextTick();
    expect(detach).not.toHaveBeenCalled();
    expect(replacement).not.toHaveBeenCalled();
    paging.value = true;
    await nextTick();
    expect(detach).toHaveBeenCalledTimes(1);
    paging.value = next;
    await nextTick();
    expect(replacement).toHaveBeenCalledTimes(1);
    wrapper.unmount();
    expect(detachReplacement).toHaveBeenCalledTimes(1);
  });

  it('useSnapPaging() 作为 hasSnap：data-snap=snap，按钮走分页接管并落到停止点', async () => {
    vi.useFakeTimers();
    try {
      const Host = defineComponent({
        setup() {
          const paging = useSnapPaging();
          return () =>
            h(Carousel as Component, {hasSnap: paging}, {default: twoSlides});
        },
      });
      const wrapper = mount(Host);
      const scroller = wrapper
        .get('.astryx-carousel-scroller')
        .element as HTMLElement;
      expect(scroller.getAttribute('data-snap')).toBe('snap');

      const {scrollBy, scrollTo} = stubScrollMethods(scroller);
      const rect = (left: number, width: number): DOMRect =>
        ({left, right: left + width, top: 0, bottom: 10, width, height: 10, x: left, y: 0, toJSON: () => ({})}) as DOMRect;
      (scroller as unknown as {getBoundingClientRect: () => DOMRect}).getBoundingClientRect = () =>
        rect(0, 100);
      Array.from(scroller.children).forEach((child, index) => {
        (child as unknown as {getBoundingClientRect: () => DOMRect}).getBoundingClientRect = () =>
          rect(index * 100, 100);
        Object.defineProperty(child, 'offsetWidth', {configurable: true, value: 100});
      });
      setScrollMetrics(scroller, {scrollWidth: 400, clientWidth: 100, scrollLeft: 0});
      await nextTick();

      const buttons = wrapper.findAll('button.astryx-button');
      await buttons[1]?.trigger('click');
      // 分页值接管：先 held-row（行不动、children translate、snap-type 暂时 none）。
      expect(scroller.style.getPropertyValue('scroll-snap-type')).toBe('none');
      expect(scroller.scrollLeft).toBe(0);
      expect(scrollBy).not.toHaveBeenCalled();
      // settle 结束 hand-back：走 scrollTo 落到最近停止点。
      for (let i = 0; i < 40; i++) {
        await vi.advanceTimersByTimeAsync(16);
        await nextTick();
      }
      expect(scrollTo).toHaveBeenCalledTimes(1);
      expect(scrollBy).not.toHaveBeenCalled();
      expect((scrollTo.mock.calls[0]?.[0] as ScrollToOptions).left).toBe(100);
      wrapper.unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('hasSnap=true（布尔）与 SnapPaging 值的 data-snap 反射一致', async () => {
    const html = await renderSsr({hasSnap: true}, {default: twoSlides});
    expect(html).toContain('data-snap="snap"');
  });
});
