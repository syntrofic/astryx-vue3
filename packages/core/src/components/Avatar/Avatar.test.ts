// Copyright (c) Meta Platforms, Inc. and affiliates.
// Avatar 组件测试：SSR 结构 / 尺寸形状 / 回退链 / 元素切换 / 可访问名合成 / 客户端行为。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, type Component, type VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Avatar from './Avatar.vue';
import AvatarStatusDot from './AvatarStatusDot.vue';
import AvatarGroup from '../AvatarGroup/AvatarGroup.vue';

async function renderSsr(
  props: Record<string, unknown> = {},
  slots: Record<string, () => VNodeChild> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Avatar as Component, props, slots),
  });
  return renderToString(app);
}

/** 稳定地取出某个元素的属性（SSR 字符串断言用）。 */
function attr(html: string, name: string): string | undefined {
  return html.match(new RegExp(`${name}="([^"]*)"`))?.[1];
}

// 官方 useTooltip 不传 lazyMount：层从挂载起常驻 DOM（keepsMounted），开/关
// 可见性由 Popover API（jsdom 无 API，由 display 回退）承担。因此
// querySelector 命中的是「存在」，可见性要另行判断。
function tooltipShown(el: HTMLElement | null | undefined): boolean {
  if (!el) return false;
  if (typeof el.showPopover === 'function') return el.matches(':popover-open');
  return el.style.display !== 'none';
}

function visibleTooltip(): HTMLElement | null {
  const all = document.body.querySelectorAll<HTMLElement>('[role="tooltip"]');
  return Array.from(all).find(el => tooltipShown(el)) ?? null;
}

describe('Avatar', () => {
  it('SSR：默认渲染装饰性 div + 稳定类 + 默认 data-* + 默认人形图标', async () => {
    const html = await renderSsr();
    expect(html).toContain('class="astryx-avatar');
    expect(html).toContain('role="presentation"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('data-shape="circle"');
    expect(html).toContain('--astryx-avatar-width:36px');
    expect(html).toContain('--astryx-avatar-height:36px');
    // 默认图标：36 × 0.6
    expect(html).toContain('<svg');
    expect(html).toContain('width="21.599999999999998"');
    // 无姓名 → 无 tooltip 哨兵
    expect(html).not.toContain('<template>');
  });

  it('SSR：name → role="img" + aria-label + tabindex + 首字母 + tooltip 哨兵', async () => {
    const html = await renderSsr({name: 'John Doe'});
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="John Doe"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('astryx-avatar-fallback');
    expect(html).toContain('data-size="md"');
    // 首字母经 CSS 变量绘制（官方 dynamicStyles.initials 形态）
    expect(html).toContain('--astryx-avatar-initials:&quot;JD&quot;');
    expect(html).toContain('--astryx-avatar-initials-alt:&quot;JD&quot; / &quot;&quot;');
    expect(html).toContain('--astryx-avatar-font-size:14.4px');
    expect(html).toContain('<template>');
  });

  it('SSR：只取首/末单词首字符，跳过标点与空白姓名', async () => {
    expect(await renderSsr({name: '  Jane   Mary  Doe '})).toContain(
      '--astryx-avatar-initials:&quot;JD&quot;',
    );
    expect(await renderSsr({name: '😀 John'})).toContain(
      '--astryx-avatar-initials:&quot;😀J&quot;',
    );
    // 只有标点的姓名仍具名，但没有首字母 → 默认图标
    const punct = await renderSsr({name: '—'});
    expect(punct).toContain('aria-label="—"');
    expect(punct).toContain('<svg');
    // 全空白姓名：等同未提供
    const blank = await renderSsr({name: '   '});
    expect(blank).toContain('role="presentation"');
    expect(blank).not.toContain('aria-label');
  });

  it('SSR：alt 优先于 name 作为可访问名，并单独决定 tooltip', async () => {
    const html = await renderSsr({name: 'John Doe', alt: 'Alt Name'});
    expect(html).toContain('aria-label="Alt Name"');
    const altOnly = await renderSsr({alt: 'Alt Name'});
    expect(altOnly).toContain('role="img"');
    expect(altOnly).not.toContain('<template>');
  });

  it('SSR：每个命名尺寸与数值尺寸都反射 data-size 与内联像素变量', async () => {
    const sizes: Array<[string | number, number]> = [
      ['xsm', 20],
      ['sm', 24],
      ['md', 36],
      ['lg', 48],
      ['xl', 128],
      [16, 16],
      [64, 64],
      [180, 180],
    ];
    for (const [size, px] of sizes) {
      const html = await renderSsr({name: 'A', size});
      expect(html, String(size)).toContain(`data-size="${size}"`);
      expect(html, String(size)).toContain(`--astryx-avatar-width:${px}px`);
      expect(html, String(size)).toContain(`--astryx-avatar-height:${px}px`);
    }
  });

  it('SSR：每个 shape 反射 data-shape（默认也输出）', async () => {
    for (const shape of ['circle', 'rounded', 'square'] as const) {
      expect(await renderSsr({name: 'A', shape})).toContain(
        `data-shape="${shape}"`,
      );
    }
  });

  it('SSR：src 渲染图片；fallbackSrc 只在主图失败后使用', async () => {
    const html = await renderSsr({src: '/a.png', fallbackSrc: '/b.png', name: 'A'});
    expect(html).toMatch(/<img src="\/a\.png"[^>]*>/);
    expect(html).not.toContain('/b.png');

    const fallbackOnly = await renderSsr({fallbackSrc: '/b.png'});
    expect(fallbackOnly).toMatch(/<img src="\/b\.png"[^>]*>/);
  });

  it('客户端：主图加载失败 → 首字母；fallbackSrc 也失败 → 首字母', async () => {
    const wrapper = mount(Avatar, {
      props: {src: '/a.png', fallbackSrc: '/b.png', name: 'John Doe'},
    });
    await wrapper.find('img').trigger('error');
    await nextTick();
    const fallbackImg = wrapper.find('img');
    expect(fallbackImg.exists()).toBe(true);
    expect(fallbackImg.attributes('src')).toBe('/b.png');
    await fallbackImg.trigger('error');
    await nextTick();
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.find('.astryx-avatar-fallback').exists()).toBe(true);
    expect(wrapper.find('.astryx-avatar-fallback').attributes('data-size')).toBe('md');
  });

  it('客户端：换 src 重新尝试加载（记录失败的具体 src）', async () => {
    const wrapper = mount(Avatar, {props: {src: '/a.png', name: 'A'}});
    await wrapper.find('img').trigger('error');
    await nextTick();
    expect(wrapper.find('img').exists()).toBe(false);
    await wrapper.setProps({src: '/b.png'});
    expect(wrapper.find('img').attributes('src')).toBe('/b.png');
  });

  it('SSR：href → 渲染 <a> + data-avatar-item，target/rel 透传', async () => {
    const html = await renderSsr({
      name: 'John Doe',
      href: '/users/john',
      target: '_blank',
      rel: 'noopener',
    });
    expect(html).toMatch(/<a [^>]*href="\/users\/john"/);
    expect(html).not.toContain('<div role="img"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener"');
    expect(html).toContain('data-avatar-item');
    expect(html).toContain('aria-label="John Doe"');
  });

  it('客户端：onClick（无 href）→ <button type="button"> 并触发点击', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Avatar, {props: {name: 'John Doe', onClick}});
    const button = wrapper.find('button');
    expect(button.exists()).toBe(true);
    expect(button.attributes('type')).toBe('button');
    expect(button.attributes('data-avatar-item')).toBe('');
    await button.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('客户端：href 优先于 onClick（渲染链接）', () => {
    const wrapper = mount(Avatar, {
      props: {name: 'A', href: '/a', onClick: vi.fn()},
    });
    const anchor = wrapper.find('a');
    expect(anchor.exists()).toBe(true);
    expect(anchor.attributes('href')).toBe('/a');
    wrapper.unmount();
  });

  it('客户端：静态根在 tooltip 关闭/组内时不加 tabindex；组内由组管理', async () => {
    const plain = mount(Avatar, {props: {name: 'A'}});
    expect(plain.find('.astryx-avatar').attributes('tabindex')).toBe('0');
    const noTooltip = mount(Avatar, {props: {name: 'A', tooltip: false}});
    expect(noTooltip.find('.astryx-avatar').attributes('tabindex')).toBeUndefined();
    const unnamed = mount(Avatar, {props: {}});
    expect(unnamed.find('.astryx-avatar').attributes('tabindex')).toBeUndefined();

    const group = mount(
      defineComponent({
        render: () =>
          h(AvatarGroup as Component, {}, {
            default: () => h(Avatar as Component, {name: 'A'}),
          }),
      }),
    );
    const avatarEl = group.find('.astryx-avatar');
    expect(avatarEl.attributes('tabindex')).toBeUndefined();
    expect(avatarEl.classes()).toContain('astryx-avatar--group');
    expect(avatarEl.attributes('data-size')).toBe('md');
    expect(avatarEl.attributes('style')).toContain(
      '--astryx-avatar-group-overlap: -9px',
    );
  });

  it('SSR：状态点 label 合成进可访问名（直接传 AvatarStatusDot）', async () => {
    const html = await renderSsr(
      {name: 'Jane Doe'},
      {status: () => h(AvatarStatusDot as Component, {label: 'Online'})},
    );
    expect(html).toContain('aria-label="Jane Doe, Online"');
    expect(html).toContain('astryx-avatar-status-dot');
    expect(html).toContain('data-variant="success"');
  });

  it('SSR：只有状态点 label 时也可访问名；无 label 时只保留姓名', async () => {
    const labelOnly = await renderSsr(
      {},
      {status: () => h(AvatarStatusDot as Component, {label: 'Online'})},
    );
    expect(labelOnly).toContain('aria-label="Online"');
    const unlabelled = await renderSsr(
      {name: 'Jane Doe'},
      {status: () => h(AvatarStatusDot as Component, {})},
    );
    expect(unlabelled).toContain('aria-label="Jane Doe"');
  });

  it('SSR：圆形状态点定位变量 = size × (1 - 1/√2)/2；方形用角定位', async () => {
    const circle = await renderSsr(
      {name: 'A'},
      {status: () => h('span', {label: 'Online'})},
    );
    expect(circle).toContain('--astryx-avatar-status-bottom:5.272077938642146px');
    expect(circle).toContain('--astryx-avatar-status-end:5.272077938642146px');
    const square = await renderSsr(
      {name: 'A', shape: 'square'},
      {status: () => h('span', {label: 'Away'})},
    );
    expect(square).not.toContain('--astryx-avatar-status-bottom');
    expect(square).toContain('astryx-avatar__status--corner');
  });

  it('SSR：调用方 aria-* / role / data-* 覆盖派生值', async () => {
    const html = await renderSsr({
      name: 'A',
      role: 'button',
      'aria-hidden': 'false',
      'aria-describedby': 'ext',
      'data-testid': 'avatar',
    });
    expect(html).toContain('role="button"');
    expect(html).toContain('aria-hidden="false"');
    expect(html).toContain('aria-describedby="ext"');
    expect(html).toContain('data-testid="avatar"');
    expect(html).toContain('tabindex="0"');
  });

  it('SSR：xstyle 合并进根元素内联样式（调用方 style 最后）', async () => {
    const html = await renderSsr({
      name: 'A',
      xstyle: {margin: '4px', width: '10px'},
    });
    expect(html).toContain('margin:4px');
    expect(html).toContain('width:10px');
  });

  it('SSR：自定义 tooltip 字符串接 aria-describedby（id 指向 tooltip 表面）', async () => {
    const html = await renderSsr({name: 'A', tooltip: 'Staff Engineer'});
    const describedBy = attr(html, 'aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${describedBy}"`);
    expect(html).toContain('>Staff Engineer</span>');
    expect(html).toContain('<template');
  });

  it('客户端：悬停显示名称 tooltip，移出后隐藏', async () => {
    const wrapper = mount(Avatar, {props: {name: 'John Doe'}, attachTo: document.body});
    await nextTick();
    await nextTick();
    // 常驻层：挂载起就在 DOM 但隐藏，无可见 tooltip。
    expect(visibleTooltip()).toBeNull();

    const root = wrapper.find('.astryx-avatar').element;
    root.dispatchEvent(new MouseEvent('mouseenter'));
    await vi.waitFor(() => {
      expect(visibleTooltip()?.textContent).toBe('John Doe');
    });

    root.dispatchEvent(new MouseEvent('mouseleave'));
    await vi.waitFor(() => expect(visibleTooltip()).toBeNull());
    // 关闭后元素仍常驻（display:none / popover 关闭态），引用不悬空。
    const resting = document.body.querySelector<HTMLElement>('[role="tooltip"]');
    expect(resting).not.toBeNull();
    expect(tooltipShown(resting)).toBe(false);
    wrapper.unmount();
  });

  it('客户端：自定义 tooltip 文本与 keyboard focus 触发', async () => {
    const wrapper = mount(Avatar, {
      props: {name: 'Jane', tooltip: 'Staff Engineer'},
      attachTo: document.body,
    });
    await nextTick();
    await nextTick();
    const root = wrapper.find('.astryx-avatar');
    (root.element as HTMLElement).focus();
    await nextTick();
    const tooltip = visibleTooltip();
    expect(tooltip?.textContent).toBe('Staff Engineer');
    const description = document.getElementById(root.attributes('aria-describedby')!);
    expect(description).toBe(tooltip?.querySelector('.astryx-tooltip__content'));
    expect(description?.textContent).toBe('Staff Engineer');
    wrapper.unmount();
  });

  it('客户端：ref 转发（defineExpose el，多根 Fragment 下仍指向根元素）', () => {
    const wrapper = mount(Avatar, {props: {name: 'A'}});
    const exposed = wrapper.vm as unknown as {el: Element | null};
    expect(exposed.el).toBe(wrapper.find('.astryx-avatar').element);
  });

  it('客户端：可交互头像缺可访问名时开发期告警', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mount(Avatar, {props: {href: '/a'}});
    await nextTick();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
