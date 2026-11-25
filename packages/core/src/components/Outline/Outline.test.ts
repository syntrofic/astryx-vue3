// Copyright (c) Meta Platforms, Inc. and affiliates.

/** @file Outline.test.ts — SSR DOM 契约 + 变体 + 键盘/点击 + 滚动监听 + useOutlineFromDOM。 */

import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, defineComponent, h, nextTick, ref} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Outline from './Outline.vue';
import {useOutlineFromDOM} from './useOutlineFromDOM';

const ITEMS = [
  {id: 'overview', label: 'Overview', level: 2},
  {id: 'installation', label: 'Installation', level: 2},
  {id: 'configuration', label: 'Configuration', level: 3},
  {id: 'api-reference', label: 'API reference', level: 2},
];

async function ssr(props: Record<string, unknown>): Promise<string> {
  return renderToString(createSSRApp({render: () => h(Outline, props as never)}));
}

// ---------------------------------------------------------------------------
// jsdom 环境垫片：jsdom 没有布局，滚动监听读取的 scrollHeight/innerHeight/
// scrollY/getBoundingClientRect 都需要显式给定。
// ---------------------------------------------------------------------------
type Restore = () => void;

function defineValue(target: object, key: string, value: unknown): Restore {
  const original = Object.getOwnPropertyDescriptor(target, key);
  Object.defineProperty(target, key, {value, configurable: true, writable: true});
  return () => {
    if (original != null) {
      Object.defineProperty(target, key, original);
    } else {
      delete (target as Record<string, unknown>)[key];
    }
  };
}

let restores: Restore[] = [];

function setScrollY(y: number): void {
  Object.defineProperty(window, 'scrollY', {value: y, configurable: true, writable: true});
}

/** 让「滚到底部」的判定不成立（jsdom 默认 scrollHeight=0）。 */
function setViewportScrollHeight(height = 4000): void {
  restores.push(defineValue(document.documentElement, 'scrollHeight', height));
}

function rect(top: number): DOMRect {
  return {
    top,
    bottom: top + 40,
    left: 0,
    right: 100,
    width: 100,
    height: 40,
    x: 0,
    y: top,
    toJSON: () => ({}),
  } as DOMRect;
}

/** 在页面里放一个标题元素，视口 top = docTop - scrollY。 */
function addHeading(id: string, docTop: number, tag = 'h2'): HTMLElement {
  const heading = document.createElement(tag);
  heading.id = id;
  heading.textContent = id;
  Object.defineProperty(heading, 'getBoundingClientRect', {
    configurable: true,
    value: () => rect(docTop - (window.scrollY as number)),
  });
  document.body.appendChild(heading);
  return heading;
}

beforeEach(() => {
  restores = [];
  restores.push(defineValue(window, 'innerHeight', 768));
  restores.push(defineValue(window, 'scrollY', 0));
  setViewportScrollHeight();
  // jsdom 未实现滚动：scrollIntoView 需要垫片。
  const scrollIntoView = vi.fn();
  (Element.prototype as unknown as {scrollIntoView: unknown}).scrollIntoView = scrollIntoView;
});

afterEach(() => {
  for (const restore of restores.reverse()) restore();
  restores = [];
  delete (Element.prototype as unknown as {scrollIntoView?: unknown}).scrollIntoView;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// SSR：DOM 契约
// ---------------------------------------------------------------------------
describe('Outline SSR', () => {
  it('根元素：nav.astryx-outline + data-density + 默认 aria-label', async () => {
    const html = await ssr({items: ITEMS});
    expect(html).toContain('class="astryx-outline"');
    expect(html).toContain('data-density="default"');
    expect(html).toContain('aria-label="Table of contents"');
    expect(html).toContain('role="list"');
    expect(html).toContain('astryx-outline-indicator');
    expect(html).toContain('aria-hidden="true"');
    // 官方 SSR 没有根内联 style（只有 xstyle 提供时才输出）
    expect(html).not.toContain('style=');
  });

  it('条目：a.astryx-outline-item + href + data-level + pressable + aria-current=location', async () => {
    const html = await ssr({items: ITEMS});
    expect(html).toContain('class="astryx-outline-item"');
    expect(html).toContain('href="#overview"');
    expect(html).toContain('href="#configuration"');
    expect(html).toContain('data-level="3"');
    expect(html).toMatch(/data-astryx-pressable(="")?[\s>]/);
    // 非受控：官方 useState(items[0].id) → SSR 首项 active
    expect((html.match(/aria-current="location"/g) ?? []).length).toBe(1);
    expect((html.match(/data-active="active"/g) ?? []).length).toBe(1);
    expect(html).toContain('data-active="active" data-level="2"');
    // 4 个 listitem + 4 个链接
    expect((html.match(/role="listitem"/g) ?? []).length).toBe(4);
    expect((html.match(/astryx-outline-item/g) ?? []).length).toBe(4);
  });

  it('density=compact → data-density="compact"', async () => {
    const html = await ssr({items: ITEMS, density: 'compact'});
    expect(html).toContain('data-density="compact"');
  });

  it('level 1-6 全部反射 data-level', async () => {
    const html = await ssr({
      items: [
        {id: 'h1', label: 'H1', level: 1},
        {id: 'h2', label: 'H2', level: 2},
        {id: 'h3', label: 'H3', level: 3},
        {id: 'h4', label: 'H4', level: 4},
        {id: 'h5', label: 'H5', level: 5},
        {id: 'h6', label: 'H6', level: 6},
      ],
    });
    for (let level = 1; level <= 6; level++) {
      expect(html).toContain(`data-level="${level}"`);
    }
  });

  it('受控 activeId：只有该条目 aria-current / data-active', async () => {
    const html = await ssr({items: ITEMS, activeId: 'installation'});
    expect((html.match(/aria-current="location"/g) ?? []).length).toBe(1);
    // aria-current 落在 installation 的 <a> 上，其余条目不激活
    expect(html).toMatch(/aria-current="location"[^>]*href="#installation"/);
    expect(html.match(/href="#overview"[^>]*aria-current/)).toBeNull();
  });

  it('受控 activeId 指向不存在的条目 → 无 aria-current', async () => {
    const html = await ssr({items: ITEMS, activeId: 'nope'});
    expect(html).not.toContain('aria-current');
  });

  it('label prop 与 aria-label 的优先级（调用方 aria-label 胜出）', async () => {
    expect(await ssr({items: ITEMS, label: 'On this page'})).toContain(
      'aria-label="On this page"',
    );
    expect(
      await ssr({items: ITEMS, label: 'On this page', 'aria-label': 'Sections'}),
    ).toContain('aria-label="Sections"');
  });

  it('空 items：ul 仍在、无条目', async () => {
    const html = await ssr({items: []});
    expect(html).toContain('role="list"');
    expect(html).not.toContain('astryx-outline-item');
    expect(html).not.toContain('aria-current');
  });

  it('data-testid / id / className / style 透传', async () => {
    const html = await ssr({
      items: ITEMS,
      'data-testid': 'outline',
      id: 'toc',
      class: 'custom-outline',
      style: 'margin-top: 8px',
    });
    expect(html).toContain('data-testid="outline"');
    expect(html).toContain('id="toc"');
    expect(html).toMatch(/class="astryx-outline custom-outline"/);
    expect(html).toMatch(/margin-top:\s*8px/);
  });

  it('xstyle 合并进根内联样式', async () => {
    const html = await ssr({items: ITEMS, xstyle: {marginTop: '4px'}});
    expect(html).toMatch(/style="[^"]*margin-top:\s*4px/);
  });

  it('items 不是数组时抛出发开期错误', () => {
    expect(() =>
      createSSRApp({render: () => h(Outline, {items: null} as never)}).mount(
        document.createElement('div'),
      ),
    ).toThrow(/items/);
  });

  it('useOutlineFromDOM：收集标题 + MutationObserver 同步', async () => {
    const Host = defineComponent({
      setup() {
        const containerRef = ref<HTMLElement | null>(null);
        const items = useOutlineFromDOM(containerRef);
        return () =>
          h('div', [
            h('div', {ref: containerRef}, [
              h('h1', {id: 'a'}, 'Alpha'),
              h('h3', {id: 'b'}, 'Beta'),
              h('h2', '领标题缺失 id 被过滤'),
            ]),
            h('pre', {id: 'probe'}, JSON.stringify(items.value)),
          ]);
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await nextTick();
    expect(wrapper.find('#probe').text()).toBe(
      JSON.stringify([
        {id: 'a', label: 'Alpha', level: 1},
        {id: 'b', label: 'Beta', level: 3},
      ]),
    );

    // MutationObserver 监听子树变化
    const container = wrapper.element.querySelector('div > div') as HTMLElement;
    const added = document.createElement('h2');
    added.id = 'c';
    added.textContent = 'Gamma';
    container.appendChild(added);
    await new Promise(resolve => setTimeout(resolve, 0));
    await nextTick();
    expect(wrapper.find('#probe').text()).toContain('"id":"c"');
    wrapper.unmount();
  });
});

// ---------------------------------------------------------------------------
// 客户端行为
// ---------------------------------------------------------------------------
describe('Outline 交互', () => {
  it('点击：preventDefault + pushState + 焦点移到目标 + navigate 回调', async () => {
    addHeading('installation', 600);
    const pushState = vi.spyOn(window.history, 'pushState');
    const wrapper = mount(Outline, {props: {items: ITEMS}, attachTo: document.body});
    await nextTick();

    const link = wrapper.findAll('a')[1]!;
    await link.trigger('click');

    expect(pushState).toHaveBeenCalledWith(null, '', '#installation');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(wrapper.emitted('navigateStart')).toEqual([['installation']]);
    // 滚动结束才落到目标并配对 navigateEnd
    expect(wrapper.emitted('navigateEnd')).toBeUndefined();
    window.dispatchEvent(new Event('scrollend'));
    await nextTick();
    expect(wrapper.emitted('navigateEnd')).toEqual([['installation']]);
    expect(wrapper.emitted('activeIdChange')).toEqual([['installation']]);
    expect(link.attributes('aria-current')).toBe('location');
    wrapper.unmount();
  });

  it('hasScrollOnClick=false：不滚动，navigateEnd 立即配对', async () => {
    addHeading('installation', 600);
    const pushState = vi.spyOn(window.history, 'pushState');
    const wrapper = mount(Outline, {
      props: {items: ITEMS, hasScrollOnClick: false},
      attachTo: document.body,
    });
    await nextTick();

    await wrapper.findAll('a')[1]!.trigger('click');

    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    expect(pushState).toHaveBeenCalledWith(null, '', '#installation');
    expect(wrapper.emitted('navigateStart')).toEqual([['installation']]);
    expect(wrapper.emitted('navigateEnd')).toEqual([['installation']]);
    // 非受控：导航到达后 active 更新
    await nextTick();
    expect(wrapper.findAll('a')[1]!.attributes('aria-current')).toBe('location');
    wrapper.unmount();
  });

  it('Space 激活链接（Enter 交给原生 click）；方向键不移动', async () => {
    addHeading('overview', 0);
    addHeading('installation', 600);
    const pushState = vi.spyOn(window.history, 'pushState');
    const wrapper = mount(Outline, {
      props: {items: ITEMS, hasScrollOnClick: false},
      attachTo: document.body,
    });
    await nextTick();

    await wrapper.findAll('a')[1]!.trigger('keydown', {key: 'ArrowDown'});
    expect(pushState).not.toHaveBeenCalled();

    await wrapper.findAll('a')[1]!.trigger('keydown', {key: ' '});
    expect(pushState).toHaveBeenCalledWith(null, '', '#installation');
    wrapper.unmount();
  });

  it('带修饰键的点击交给浏览器；目标不存在时不吞点击', async () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const wrapper = mount(Outline, {props: {items: ITEMS}, attachTo: document.body});
    await nextTick();

    const link = wrapper.findAll('a')[0]!;
    const modified = new MouseEvent('click', {bubbles: true, cancelable: true, metaKey: true});
    link.element.dispatchEvent(modified);
    expect(modified.defaultPrevented).toBe(false);
    expect(pushState).not.toHaveBeenCalled();

    // 'overview' 不在 DOM → 不 preventDefault、不导航
    const plain = new MouseEvent('click', {bubbles: true, cancelable: true});
    link.element.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(false);
    expect(pushState).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('受控模式：点击只通知，不自行改 active', async () => {
    addHeading('installation', 600);
    const onActiveIdChange = vi.fn();
    const onUpdate = vi.fn();
    const wrapper = mount(Outline, {
      props: {
        items: ITEMS,
        activeId: 'overview',
        hasScrollOnClick: false,
        onActiveIdChange,
        'onUpdate:activeId': onUpdate,
      },
      attachTo: document.body,
    });
    await nextTick();

    await wrapper.findAll('a')[1]!.trigger('click');
    expect(onActiveIdChange).toHaveBeenCalledWith('installation');
    expect(onUpdate).toHaveBeenCalledWith('installation');
    await nextTick();
    expect(wrapper.findAll('a')[1]!.attributes('aria-current')).toBeUndefined();
    expect(wrapper.findAll('a')[0]!.attributes('aria-current')).toBe('location');
    wrapper.unmount();
  });

  it('滚动监听：滚动位置决定 active 项（rAF 同步化）', async () => {
    addHeading('overview', 100);
    addHeading('installation', 600);
    addHeading('configuration', 1200);
    addHeading('api-reference', 1800);
    // 让 rAF 同步执行，便于断言滚动后的状态
    const originalRaf = window.requestAnimationFrame;
    window.requestAnimationFrame = ((callback: FrameRequestCallback) => {
      callback(0);
      return 0;
    }) as typeof window.requestAnimationFrame;

    const onActiveIdChange = vi.fn();
    const wrapper = mount(Outline, {
      props: {items: ITEMS, onActiveIdChange},
      attachTo: document.body,
    });
    await nextTick();
    expect(wrapper.findAll('a')[0]!.attributes('aria-current')).toBe('location');

    setScrollY(650); // installation 顶部 600 - 650 = -50 ≤ 0 → 已过
    window.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.findAll('a')[1]!.attributes('aria-current')).toBe('location');
    expect(onActiveIdChange).toHaveBeenCalledWith('installation');

    setScrollY(1300); // configuration 也已过（1200-1300=-100）；api-reference 未过
    window.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.findAll('a')[2]!.attributes('aria-current')).toBe('location');
    expect(onActiveIdChange).toHaveBeenLastCalledWith('configuration');

    // 到底部：last item 激活
    setScrollY(4000);
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      configurable: true,
      value: 4000,
    });
    window.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.findAll('a')[3]!.attributes('aria-current')).toBe('location');

    window.requestAnimationFrame = originalRaf;
    wrapper.unmount();
  });

  it('受控模式关闭内置滚动监听', async () => {
    addHeading('overview', 100);
    addHeading('installation', 600);
    const wrapper = mount(Outline, {
      props: {items: ITEMS, activeId: 'overview'},
      attachTo: document.body,
    });
    await nextTick();
    setScrollY(650);
    window.dispatchEvent(new Event('scroll'));
    await nextTick();
    expect(wrapper.findAll('a')[0]!.attributes('aria-current')).toBe('location');
    wrapper.unmount();
  });
});
