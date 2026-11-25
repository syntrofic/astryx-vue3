// Copyright (c) Meta Platforms, Inc. and affiliates.

import {afterEach, describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import ScrollableArea from './ScrollableArea.vue';

/** jsdom 的 style 序列化会在冒号后补空格；断言前归一化空白。 */
function styleOf(wrapper: {attributes: (name: string) => string | undefined}): string {
  return (wrapper.attributes('style') ?? '').replace(/:\s+/g, ':').trim();
}

async function ssr(props: Record<string, unknown> = {}, content = 'Content'): Promise<string> {
  const app = createSSRApp({
    // 测试辅助：props 是 JSON 形状的宽松对象，`label` 必填由 fixture 保证。
    render: () => h(ScrollableArea, props as never, {default: () => content}),
  });
  return renderToString(app);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ScrollableArea', () => {
  it('SSR 冒烟：viewport.astryx-scrollable-area + data-axis/role/aria-label + data-scroll-*', async () => {
    const html = await ssr({label: 'Test area'});
    expect(html).toContain('class="astryx-scrollable-area"');
    expect(html).toContain('data-axis="block"');
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Test area"');
    expect(html).toContain('data-scroll-axis="block"');
    // SSR 首帧：初始状态四条边都视为「在上/下端」。
    expect(html).toContain('data-scroll-inline-start="true"');
    expect(html).toContain('data-scroll-inline-end="true"');
    expect(html).toContain('data-scroll-block-start="true"');
    expect(html).toContain('data-scroll-block-end="true"');
    // 未测得可滚动 → 不输出 tabindex / data-scrollable-*。
    expect(html).not.toContain('tabindex');
    expect(html).not.toContain('data-scrollable-inline');
    expect(html).not.toContain('data-scrollable-block');
  });

  it('内容盒是 viewport 的唯一子元素，带 data-scroll-content=""', async () => {
    const html = await ssr({label: 'L'});
    // Vue SSR 对空字符串属性输出裸属性名（jsdom 归一化后与官方 `=""` 等价）。
    expect(html).toMatch(/<div [^>]*class="astryx-scrollable-area__content[^"]*"[^>]*>/);
    expect(html).toContain('data-scroll-content');
    expect(html.match(/data-scroll-content/g)?.length).toBe(1);
  });

  it('axis 逐项反射为 data-axis + overscroll-behavior（只对请求轴）', async () => {
    // jsdom 的 CSSStyleDeclaration 会把 overscroll-behavior-x/y 折叠成 shorthand，
    // 这里用 SSR HTML（逐条长手写属性）核对。
    const block = await ssr({label: 'L', axis: 'block'});
    expect(block).toContain('data-axis="block"');
    expect(block).toContain('overscroll-behavior-y:auto');
    expect(block).not.toContain('overscroll-behavior-x');

    const inline = await ssr({label: 'L', axis: 'inline'});
    expect(inline).toContain('data-axis="inline"');
    expect(inline).toContain('overscroll-behavior-x:auto');
    expect(inline).not.toContain('overscroll-behavior-y');

    const both = await ssr({label: 'L', axis: 'both'});
    expect(both).toContain('overscroll-behavior-x:auto');
    expect(both).toContain('overscroll-behavior-y:auto');
  });

  it('overflow 走内联 CSS 变量（ADR-4），首帧 clip/clip', () => {
    const wrapper = mount(ScrollableArea, {props: {label: 'L'}});
    const style = styleOf(wrapper);
    expect(style).toContain('--astryx-scroll-overflow-x:clip');
    expect(style).toContain('--astryx-scroll-overflow-y:clip');
  });

  it('stickyContainment="always" 时首帧按请求轴输出 auto/hidden', () => {
    const block = mount(ScrollableArea, {
      props: {label: 'L', stickyContainment: 'always'},
    });
    expect(styleOf(block)).toContain('--astryx-scroll-overflow-x:hidden');
    expect(styleOf(block)).toContain('--astryx-scroll-overflow-y:auto');

    const both = mount(ScrollableArea, {
      props: {label: 'L', stickyContainment: 'always', axis: 'both'},
    });
    expect(styleOf(both)).toContain('--astryx-scroll-overflow-x:auto');
    expect(styleOf(both)).toContain('--astryx-scroll-overflow-y:auto');
  });

  it('role 两值 + label → aria-label', () => {
    const group = mount(ScrollableArea, {props: {label: 'L'}});
    expect(group.attributes('role')).toBe('group');
    expect(group.attributes('aria-label')).toBe('L');

    const region = mount(ScrollableArea, {props: {label: 'L', role: 'region'}});
    expect(region.attributes('role')).toBe('region');
  });

  it('sizing 是内联 CSS 变量 + 条件类；无 sizing 时无对应变量', () => {
    const wrapper = mount(ScrollableArea, {
      props: {label: 'L', width: 300, height: '50vh', maxWidth: 600, minHeight: 100},
    });
    const style = styleOf(wrapper);
    expect(style).toContain('--astryx-scrollable-area-width:300px');
    expect(style).toContain('--astryx-scrollable-area-height:50vh');
    expect(style).toContain('--astryx-scrollable-area-max-width:600px');
    expect(style).toContain('--astryx-scrollable-area-min-height:100px');
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        'astryx-scrollable-area__width',
        'astryx-scrollable-area__height',
        'astryx-scrollable-area__max-width',
        'astryx-scrollable-area__min-height',
      ]),
    );

    const plain = mount(ScrollableArea, {props: {label: 'L'}});
    expect(styleOf(plain)).not.toContain('--astryx-scrollable-area-width');
    expect(plain.classes()).not.toContain('astryx-scrollable-area__width');
  });

  it('isFullBleed → 内部类', () => {
    const wrapper = mount(ScrollableArea, {props: {label: 'L', isFullBleed: true}});
    expect(wrapper.classes()).toContain('astryx-scrollable-area__full-bleed');
    expect(mount(ScrollableArea, {props: {label: 'L'}}).classes()).not.toContain(
      'astryx-scrollable-area__full-bleed',
    );
  });

  it('内容 padding 走共享 Layout 类（逐边解析）+ 非 block 轴 max-content', () => {
    const wrapper = mount(ScrollableArea, {
      props: {label: 'L', padding: 2, paddingInline: 3, paddingBlockEnd: 1},
    });
    const content = wrapper.element.children[0] as HTMLElement;
    expect(content.className).toContain('astryx-layout__padding-2');
    expect(content.className).toContain('astryx-layout__padding-inline-3');
    expect(content.className).toContain('astryx-layout__padding-block-end-1');
    expect(content.className).not.toContain(
      'astryx-scrollable-area__content-inline-overflow',
    );

    const inlineAxis = mount(ScrollableArea, {props: {label: 'L', axis: 'inline'}});
    expect((inlineAxis.element.children[0] as HTMLElement).className).toContain(
      'astryx-scrollable-area__content-inline-overflow',
    );
  });

  it('调用方 style 的 overflow 声明被行为接管（官方 withoutOwnedOverflow），其余保留', () => {
    const wrapper = mount(ScrollableArea, {
      props: {label: 'L'},
      attrs: {style: {overflow: 'visible', overflowY: 'scroll', color: 'blue'}},
    });
    const style = styleOf(wrapper);
    expect(style).toContain('color:blue');
    expect(style).not.toContain('overflow:visible');
    expect(style).not.toContain('overflow-y:scroll');
  });

  it('attrs 透传到 viewport（id / data-* / 事件）并合并 class', () => {
    const wrapper = mount(ScrollableArea, {
      props: {label: 'L'},
      attrs: {id: 'scroll-1', 'data-testid': 'scroll', class: 'consumer'},
    });
    expect(wrapper.attributes('id')).toBe('scroll-1');
    expect(wrapper.attributes('data-testid')).toBe('scroll');
    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['astryx-scrollable-area', 'consumer']),
    );
  });

  it('xstyle 合并进 viewport 内联样式', () => {
    const wrapper = mount(ScrollableArea, {
      props: {label: 'L', xstyle: {border: '1px solid red'}},
    });
    expect(styleOf(wrapper)).toContain('border:1px solid red');
  });

  it('ref 转发：defineExpose 暴露 viewport 元素', () => {
    const wrapper = mount(ScrollableArea, {props: {label: 'L'}});
    const exposed = wrapper.vm as unknown as {
      el: HTMLElement | null;
      content: HTMLElement | null;
    };
    expect(exposed.el).toBe(wrapper.element);
    expect(exposed.content).toBe(wrapper.element.children[0]);
  });

  it('客户端测量：可滚动时输出 tabindex=0 / data-scrollable-*，滚动到端部更新 data-scroll-*', async () => {
    // jsdom 没有布局：用 stub 的 computed style + 几何属性模拟一个可滚动 viewport。
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({
      display: 'block',
      writingMode: 'horizontal-tb',
      direction: 'ltr',
      overflowX: 'visible',
      overflowY: 'auto',
    } as CSSStyleDeclaration);

    const wrapper = mount(ScrollableArea, {props: {label: 'L', axis: 'block'}});
    const viewport = wrapper.element as HTMLElement;
    Object.defineProperties(viewport, {
      isConnected: {value: true, configurable: true},
      clientWidth: {value: 200, configurable: true},
      clientHeight: {value: 100, configurable: true},
      scrollWidth: {value: 200, configurable: true},
      scrollHeight: {value: 400, configurable: true},
      scrollTop: {value: 0, configurable: true},
    });

    // 触发重测（window resize 是官方监听的事件之一）。
    window.dispatchEvent(new Event('resize'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await wrapper.vm.$nextTick();

    expect(viewport.getAttribute('tabindex')).toBe('0');
    expect(viewport.getAttribute('data-scrollable-block')).toBe('true');
    expect(viewport.getAttribute('data-scroll-block-start')).toBe('true');
    // 官方在「不在端部」时输出 undefined（属性被移除），不是 "false"。
    expect(viewport.getAttribute('data-scroll-block-end')).toBeNull();

    // 滚到底部：只更新 offset，不重新全量测量。
    // （此前由 ResizeObserver / MutationObserver 排队的全量测量帧可能仍未执行，
    //  先等一帧让滚动后的状态落地。）
    await new Promise((resolve) => setTimeout(resolve, 20));
    Object.defineProperty(viewport, 'scrollTop', {value: 300, configurable: true});
    viewport.dispatchEvent(new Event('scroll'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    await wrapper.vm.$nextTick();
    expect(viewport.getAttribute('data-scroll-block-start')).toBeNull();
    expect(viewport.getAttribute('data-scroll-block-end')).toBe('true');
  });
});
