// Copyright (c) Meta Platforms, Inc. and affiliates.
// AvatarGroup 测试：SSR 结构 / 尺寸形状上下文 / 重叠 / roving tabindex / 键盘提示。

import {describe, expect, it, vi} from 'vitest';
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  type Component,
  type VNodeChild,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import AvatarGroup from './AvatarGroup.vue';
import AvatarGroupOverflow from './AvatarGroupOverflow.vue';
import Avatar from '../Avatar/Avatar.vue';

async function renderSsr(
  props: Record<string, unknown> = {},
  slots: Record<string, () => VNodeChild> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(AvatarGroup as Component, props, slots),
  });
  return renderToString(app);
}

/** 组内成员：真实 Avatar 子元素（可交互/静态）。 */
function mountGroup(
  avatarProps: Array<Record<string, unknown>> = [{name: 'A'}],
  groupProps: Record<string, unknown> = {},
  attachTo?: string,
) {
  return mount(
    defineComponent({
      render: () =>
        h(
          AvatarGroup as Component,
          groupProps,
          {
            default: () =>
              avatarProps.map((props, index) =>
                h(Avatar as Component, {key: index, ...props}),
              ),
          },
        ),
    }),
    attachTo ? {attachTo} : {},
  );
}

describe('AvatarGroup', () => {
  it('SSR：role="group" + 默认 aria-label + 稳定类 + data-* + 重叠变量', async () => {
    const html = await renderSsr({}, {default: () => h('span', 'A')});
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Avatars"');
    expect(html).toContain('class="astryx-avatar-group');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('data-shape="circle"');
    expect(html).toContain('--astryx-avatar-group-overlap:-9px');
  });

  it('SSR：每个尺寸的重叠量 = round(size × 0.25)', async () => {
    const expected: Array<[string | number, number]> = [
      ['xsm', 5],
      ['sm', 6],
      ['md', 9],
      ['lg', 12],
      ['xl', 32],
      [64, 16],
    ];
    for (const [size, overlap] of expected) {
      const html = await renderSsr({size}, {default: () => h('span', 'A')});
      expect(html, String(size)).toContain(`data-size="${size}"`);
      expect(html, String(size)).toContain(
        `--astryx-avatar-group-overlap:-${overlap}px`,
      );
    }
  });

  it('SSR：每个 shape 反射 data-shape（默认也输出）', async () => {
    for (const shape of ['circle', 'rounded', 'square'] as const) {
      expect(
        await renderSsr({shape}, {default: () => h('span', 'A')}),
      ).toContain(`data-shape="${shape}"`);
    }
  });

  it('SSR：调用方 aria-label / aria-describedby 覆盖默认值', async () => {
    const html = await renderSsr(
      {'aria-label': 'Team', 'aria-describedby': 'ext'},
      {default: () => h('span', 'A')},
    );
    expect(html).toContain('aria-label="Team"');
    expect(html).toContain('aria-describedby="ext"');
  });

  it('SSR：空组不渲染键盘提示；静态子元素不产生 tab 停靠点', async () => {
    const empty = await renderSsr();
    expect(empty).toContain('astryx-avatar-group');
    const staticGroup = await renderSsr({}, {default: () => h('span', 'A')});
    expect(staticGroup).not.toContain('Use arrow keys');
    expect(staticGroup).not.toContain('aria-describedby');
  });

  it('SSR：组尺寸/形状覆盖子 Avatar 自己的 props', async () => {
    const app = createSSRApp({
      render: () =>
        h(
          AvatarGroup as Component,
          {size: 'lg', shape: 'rounded'},
          {
            default: () => h(Avatar as Component, {name: 'A', size: 'xsm'}),
          },
        ),
    });
    const html = await renderToString(app);
    expect(html).toContain('data-size="lg"');
    expect(html).toContain('data-shape="rounded"');
    expect(html).toContain('--astryx-avatar-width:48px');
    expect(html).toContain('--astryx-avatar-group-overlap:-12px');
    expect(html).toContain('astryx-avatar--group');
  });

  it('客户端：静态头像组保持不可聚焦、无提示', async () => {
    const wrapper = mountGroup([{name: 'A'}, {name: 'B'}]);
    await nextTick();
    expect(wrapper.attributes('aria-describedby')).toBeUndefined();
    expect(wrapper.find('.astryx-visually-hidden__clip').exists()).toBe(false);
    const avatars = wrapper.findAll('.astryx-avatar');
    expect(avatars).toHaveLength(2);
    for (const avatar of avatars) {
      expect(avatar.attributes('tabindex')).toBeUndefined();
    }
  });

  it('客户端：可交互子元素 → 单一 Tab 停靠点 + 键盘提示 + aria-describedby', async () => {
    const wrapper = mountGroup([
      {name: 'A', href: '/a'},
      {name: 'B', href: '/b'},
    ]);
    await nextTick();
    await nextTick();

    const describedBy = wrapper.attributes('aria-describedby');
    expect(describedBy).toBeTruthy();
    const hint = wrapper.find('.astryx-visually-hidden__clip');
    expect(hint.exists()).toBe(true);
    expect(hint.text()).toBe('Use arrow keys to move between avatars');
    expect(hint.attributes('id')).toBe(describedBy);

    const links = wrapper.findAll('a');
    expect(links).toHaveLength(2);
    expect(links[0]?.attributes('tabindex')).toBe('0');
    expect(links[1]?.attributes('tabindex')).toBe('-1');
  });

  it('客户端：方向键在可交互成员间 roving，Home/End 到首尾', async () => {
    const wrapper = mountGroup(
      [
        {name: 'A', href: '/a'},
        {name: 'B', href: '/b'},
        {name: 'C', href: '/c'},
      ],
      {},
      'body',
    );
    await nextTick();
    await nextTick();
    const links = wrapper.findAll('a');
    const [first, second, third] = links.map(
      link => link.element as HTMLElement,
    ) as [HTMLElement, HTMLElement, HTMLElement];

    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
    expect(document.activeElement).toBe(second);
    expect(second.getAttribute('tabindex')).toBe('0');
    expect(first.getAttribute('tabindex')).toBe('-1');

    second.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
    expect(document.activeElement).toBe(third);

    // 末尾继续向前绕回第一个
    third.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
    expect(document.activeElement).toBe(first);

    second.dispatchEvent(new KeyboardEvent('keydown', {key: 'Home', bubbles: true}));
    expect(document.activeElement).toBe(first);
    second.dispatchEvent(new KeyboardEvent('keydown', {key: 'End', bubbles: true}));
    expect(document.activeElement).toBe(third);
    wrapper.unmount();
  });

  it('客户端：调用方 keydown preventDefault 阻止内建 roving', async () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(
            AvatarGroup as Component,
            {
              onKeydown: (event: KeyboardEvent) => event.preventDefault(),
            },
            {
              default: () =>
                ['A', 'B'].map((name, index) =>
                  h(Avatar as Component, {key: index, name, href: `/${name}`}),
                ),
            },
          ),
      }),
      {attachTo: document.body},
    );
    await nextTick();
    await nextTick();
    const [first, second] = wrapper
      .findAll('a')
      .map(link => link.element as HTMLElement);
    first?.focus();
    first?.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(document.activeElement).toBe(first);
    expect(second?.getAttribute('tabindex')).toBe('-1');
    wrapper.unmount();
  });

  it('客户端：组内 Overflow 按钮参与 roving 顺序', async () => {
    const onClick = vi.fn();
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(
            AvatarGroup as Component,
            {},
            {
              default: () => [
                h(Avatar as Component, {key: 0, name: 'A', href: '/a'}),
                h(AvatarGroupOverflow as Component, {
                  key: 1,
                  count: 3,
                  onClick,
                }),
              ],
            },
          ),
      }),
      {attachTo: document.body},
    );
    await nextTick();
    await nextTick();
    const link = wrapper.find('a').element as HTMLElement;
    const button = wrapper.find('button').element as HTMLElement;
    expect(link.getAttribute('tabindex')).toBe('0');
    expect(button.getAttribute('tabindex')).toBe('-1');

    link.focus();
    link.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
    expect(document.activeElement).toBe(button);

    await wrapper.find('button').trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('客户端：溢出指示器继承组的 size/shape 与重叠变量', async () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(
            AvatarGroup as Component,
            {size: 'lg', shape: 'rounded'},
            {
              default: () => [
                h(Avatar as Component, {key: 0, name: 'A'}),
                h(AvatarGroupOverflow as Component, {key: 1, count: 2}),
              ],
            },
          ),
      }),
    );
    const overflow = wrapper.find('.astryx-avatar-group-overflow');
    expect(overflow.attributes('data-size')).toBe('lg');
    expect(overflow.attributes('data-shape')).toBe('rounded');
    expect(overflow.attributes('style')).toContain(
      '--astryx-avatar-group-overlap: -12px',
    );
  });

  it('SSR：xstyle 合并进根内联样式', async () => {
    const html = await renderSsr(
      {xstyle: {marginInlineStart: '2px'}},
      {default: () => h('span', 'A')},
    );
    expect(html).toContain('margin-inline-start');
  });

  it('客户端：ref 转发（defineExpose el）', () => {
    const wrapper = mount(AvatarGroup, {
      slots: {default: () => h(Avatar as Component, {name: 'A'})},
    });
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(wrapper.element);
  });
});
