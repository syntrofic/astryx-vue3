// Copyright (c) Meta Platforms, Inc. and affiliates.
// List 组件测试：SSR 结构 / density / edge / header / listStyle / 上下文传播。

import {describe, expect, it} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, shallowRef, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import List from './List.vue';
import ListItem from './ListItem.vue';
import {createReorderable, type Reorderable} from '../../reorderable';
import {ListReorderScope, useListReorderScope} from './ListReorderScope';

describe('ListReorderScope', () => {
  it('provides a nullable session and reorders native rows through its handles', async () => {
    const order = ref(['Alpha', 'Beta', 'Fixed']);
    const enabled = shallowRef<Reorderable | undefined>(createReorderable({
      onReorder({key, to}) {
        const next = [...order.value];
        next.splice(next.indexOf(String(key)), 1);
        next.splice(to, 0, String(key));
        order.value = next;
      },
    }));
    let scope: ReturnType<typeof useListReorderScope> | undefined;
    const wrapper = mount(defineComponent({
      setup() {
        const list = shallowRef<HTMLElement | null>(null);
        const fixed = shallowRef<HTMLElement | null>(null);
        const reorder = useListReorderScope(enabled, () => list.value, 'scope-instructions');
        scope = reorder;
        return () => {
          const context = reorder.value;
          const session = context?.session;
          return h(ListReorderScope, {reorder: context}, {
            default: () => h('div', {ref: list, ...session?.listStyle}, order.value.map(key => h('div', {
              key, 'data-row': key, ...session?.rowStyle, ...(key === 'Fixed' && {ref: fixed}),
            }, [
              key,
              session == null ? null : key === 'Fixed'
                ? h(session.RowName, {row: fixed, label: 'Fixed'})
                : h(session.Handle, {itemKey: key, label: h('strong', key)}),
            ]))),
          });
        };
      },
    }), {attachTo: document.body});
    try {
      const session = scope?.value?.session;
      expect(session).toBeDefined();
      expect(scope?.value?.options.onReorder).toBeTypeOf('function');
      session?.commit();
      const firstHandle = wrapper.get('[data-row="Alpha"] button');
      expect(firstHandle.attributes('aria-label')).toMatch(/Alpha/u);
      expect(wrapper.find('#scope-instructions').exists()).toBe(true);
      await firstHandle.trigger('click');
      expect(session?.ownsCommit()).toBe(true);
      await firstHandle.trigger('keydown', {key: 'ArrowDown'});
      await nextTick();
      expect(wrapper.findAll('[data-row]').map(row => row.attributes('data-row'))).toEqual(['Beta', 'Alpha', 'Fixed']);
      await wrapper.get('[data-row="Alpha"] button').trigger('keydown', {key: 'Escape'});
      expect(session?.ownsCommit()).toBe(false);
      enabled.value = undefined;
      await nextTick();
      expect(scope?.value).toBeNull();
      expect(wrapper.find('[data-astryx-list-reorder]').exists()).toBe(false);
      expect(wrapper.get('[data-row="Alpha"]').text()).toBe('Alpha');
    } finally {
      wrapper.unmount();
    }
  });
});

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({render: () => h(List as Component, props, slots)});
  return renderToString(app);
}

describe('List', () => {
  it('SSR 渲染 ul：稳定类 + role=list + data-density / data-list-style', async () => {
    const html = await render({}, {default: () => h('li', 'One')});
    expect(html).toContain('<ul');
    expect(html).toContain('class="astryx-list');
    expect(html).toContain('role="list"');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('data-list-style="none"');
    expect(html).toContain('<li>One</li>');
  });

  it('density / hasDividers / edge 产出内部修饰类', async () => {
    const html = await render(
      {density: 'compact', hasDividers: true, edge: 'outset'},
      {default: () => h('li', 'x')},
    );
    expect(html).toContain('data-density="compact"');
    expect(html).toContain('astryx-list--dividers');
    expect(html).toContain('astryx-list--reaches-container');
  });

  it('listStyle=decimal 渲染 ol 并写 start（start>1 时用动态 counter 变量）', async () => {
    const html = await render(
      {listStyle: 'decimal', start: 3},
      {default: () => h('li', 'x')},
    );
    expect(html).toContain('<ol');
    expect(html).toContain('start="3"');
    expect(html).toContain('data-list-style="decimal"');
    expect(html).toMatch(/style="--astryx-list-counter:astryx-list 2;?/);
  });

  it('listStyle=decimal 且 start=1 时不写 start，用静态 counter', async () => {
    const html = await render(
      {listStyle: 'decimal', start: 1},
      {default: () => h('li', 'x')},
    );
    expect(html).not.toContain('start="1"');
    expect(html).toContain('astryx-list--counter');
  });

  it('header 渲染包裹元素、header id 与 aria-labelledby 关联', async () => {
    const html = await render({header: 'Title'}, {default: () => h('li', 'x')});
    expect(html).toContain('astryx-list__wrapper');
    expect(html).toContain('astryx-list__header');
    const headerId = /<div id="([^"]+)" class="astryx-list__header"/.exec(html)?.[1];
    expect(headerId).toBeTruthy();
    expect(html).toContain(`aria-labelledby="${headerId}"`);
  });

  it('edge=bleed 且无 header 时列表元素带 data-container-corner', async () => {
    const html = await render({edge: 'bleed'}, {default: () => h('li', 'x')});
    expect(html).toContain('data-container-corner');
  });

  it('edgeCompensation=inline 等价于 edge=outset；edge 优先', async () => {
    const compensation = await render(
      {edgeCompensation: 'inline'},
      {default: () => h('li', 'x')},
    );
    expect(compensation).toContain('astryx-list--reaches-container');
    const both = await render(
      {edge: 'padded', edgeCompensation: 'inline'},
      {default: () => h('li', 'x')},
    );
    expect(both).not.toContain('astryx-list--reaches-container');
  });

  it('ListItem 通过 ListContext 继承 density / listStyle 并绘制 marker', async () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(List as Component, {density: 'compact', listStyle: 'disc'}, {
            default: () => h(ListItem as Component, {label: 'Row'}),
          }),
      }),
    );
    const li = wrapper.find('li');
    expect(li.exists()).toBe(true);
    expect(li.classes()).toContain('astryx-list-item');
    expect(li.attributes('data-density')).toBe('compact');
    expect(li.find('.astryx-list-item__marker-disc').exists()).toBe(true);
  });

  it('有序列表的 ListItem 使用共享 marker 列（marker-content 包裹）', () => {
    const wrapper = mount(
      defineComponent({
        render: () =>
          h(List as Component, {listStyle: 'decimal'}, {
            default: () => h(ListItem as Component, {label: 'Row'}),
          }),
      }),
    );
    expect(wrapper.find('.astryx-list-item__marker-number--decimal').exists()).toBe(true);
    expect(wrapper.find('.astryx-item__marker-content').exists()).toBe(true);
    expect(wrapper.find('li').attributes('data-astryx-focus-owner')).toBeUndefined();
  });

  it('ListItem 重渲染后 marker 接缝仍按身份命中（共享列保持两格）', async () => {
    const wrapper = mount(
      defineComponent({
        data: () => ({label: 'Row'}),
        render() {
          return h(
            List as Component,
            {listStyle: 'decimal'},
            {
              default: () =>
                h(ListItem as Component, {label: (this as {label: string}).label}),
            },
          );
        },
      }),
    );
    expect(wrapper.find('.astryx-item__marker-content').exists()).toBe(true);
    (wrapper.vm as unknown as {label: string}).label = 'Updated row';
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.astryx-item__label').text()).toBe('Updated row');
    expect(wrapper.find('.astryx-item__marker-content').exists()).toBe(true);
    expect(wrapper.find('.astryx-list-item__marker-number--decimal').exists()).toBe(true);
  });

  it('List listStyle 切换（decimal → disc）后 marker 接缝随之切换', async () => {
    const wrapper = mount(
      defineComponent({
        data: () => ({listStyle: 'decimal'}),
        render() {
          return h(
            List as Component,
            {listStyle: (this as {listStyle: string}).listStyle},
            {default: () => h(ListItem as Component, {label: 'Row'})},
          );
        },
      }),
    );
    expect(wrapper.find('.astryx-list-item__marker-number--decimal').exists()).toBe(true);
    expect(wrapper.find('.astryx-item__marker-content').exists()).toBe(true);
    (wrapper.vm as unknown as {listStyle: string}).listStyle = 'disc';
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.astryx-list-item__marker-disc').exists()).toBe(true);
    // 非编号行不再走 marker/content 两格。
    expect(wrapper.find('.astryx-item__marker-content').exists()).toBe(false);
  });

  it('xstyle / style 合并到内联样式', async () => {
    const html = await render(
      {xstyle: {'margin-top': '4px'}, style: {color: 'red'}},
      {default: () => h('li', 'x')},
    );
    expect(html).toContain('margin-top:4px');
    expect(html).toContain('color:red');
  });
});
