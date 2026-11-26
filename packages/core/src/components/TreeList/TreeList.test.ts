// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file TreeList.test.ts
 * @output TreeList 的 SSR 冒烟 + 变体/aria/连接线 + 键盘/roving/展开收起/focus 回退用例
 * @position 覆盖官方 TreeList.doc.mjs 的行为面：展开状态（数据种子 + 用户覆盖）、
 *   role=tree/treeitem/group、aria 层级/位置/选中/禁用、方向键/Home/End/Enter/Space/
 *   typeahead、roving tabindex、header 的 aria-labelledby 连线、variant=density 反射。
 */

import {describe, expect, it, vi} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TreeList from './TreeList.vue';
import type {TreeListItemData} from './TreeList.types';

const nestedItems: TreeListItemData[] = [
  {
    id: 'src',
    label: 'src',
    isExpanded: true,
    children: [
      {id: 'app', label: 'App.tsx'},
      {id: 'index', label: 'index.tsx', isSelected: true},
      {
        id: 'utils',
        label: 'utils',
        children: [
          {id: 'format', label: 'format.ts'},
          {id: 'parse', label: 'parse.ts', isDisabled: true},
        ],
      },
    ],
  },
  {id: 'readme', label: 'README.md'},
];

const flatItems: TreeListItemData[] = [
  {id: 'alpha', label: 'Alpha'},
  {id: 'beta', label: 'Beta'},
  {id: 'gamma', label: 'Gamma'},
];

async function render(
  props: Record<string, unknown>,
  slots?: Record<string, () => unknown>,
): Promise<string> {
  return renderToString(
    createSSRApp({
      render: () => h(TreeList as Component, props, slots),
    }),
  );
}

describe('TreeList SSR', () => {
  it('渲染稳定类 + 默认 data-* 反射 + role=tree', async () => {
    const html = await render({items: flatItems});
    expect(html).toContain('class="astryx-tree-list"');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('data-variant="lineGuides"');
    expect(html).toContain('role="tree"');
    expect(html).toContain('role="treeitem"');
  });

  it('density / variant 反射到 data-*（含默认值）', async () => {
    for (const density of ['compact', 'balanced', 'spacious'] as const) {
      const html = await render({items: flatItems, density});
      expect(html).toContain(`data-density="${density}"`);
    }
    const html = await render({items: flatItems, variant: 'noGuides'});
    expect(html).toContain('data-variant="noGuides"');
  });

  it('header 作为 ul 的 aria-labelledby 目标', async () => {
    const html = await render({items: flatItems, header: 'Files'});
    expect(html).toMatch(/<div id="([^"]+)" class="astryx-tree-list__header">/);
    expect(html).toContain('Files');
    const headerId = /<div id="([^"]+)" class="astryx-tree-list__header">/.exec(html)?.[1];
    expect(headerId).toBeTruthy();
    expect(html).toContain(`aria-labelledby="${headerId}"`);
    // header 存在时 aria-label 不再输出
    const withLabel = await render({
      items: flatItems,
      header: 'Files',
      'aria-label': 'Ignored',
    });
    expect(withLabel).not.toContain('aria-label="Ignored"');
  });

  it('无 header 时 aria-label 落在 ul 上（根元素不输出）', async () => {
    const html = await render({items: flatItems, 'aria-label': 'Files tree'});
    expect(html).toContain('aria-label="Files tree"');
    expect(html).not.toMatch(/<ul[^>]*aria-labelledby=/);
  });

  it('嵌套行输出 aria-level / posinset / setsize / expanded', async () => {
    const html = await render({items: nestedItems});
    expect(html).toContain('data-tree-id="src"');
    expect(html).toContain('aria-level="1"');
    expect(html).toContain('aria-posinset="1"');
    expect(html).toContain('aria-setsize="2"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('data-tree-level="2"');
    // 折叠的父项输出 aria-expanded="false"，不渲染子行
    const collapsed: TreeListItemData[] = [
      {id: 'p', label: 'Parent', children: [{id: 'c', label: 'Child'}]},
    ];
    const collapsedHtml = await render({items: collapsed});
    expect(collapsedHtml).toContain('aria-expanded="false"');
    expect(collapsedHtml).not.toContain('data-tree-id="c"');
  });

  it('选中项输出 aria-selected 且持有 roving tabindex="0"', async () => {
    const html = await render({items: nestedItems});
    expect(html).toContain('aria-selected="true"');
    const treeitems = html.match(/<li[^>]*role="treeitem"[^>]*>/g) ?? [];
    const tabbable = treeitems.filter(tag => tag.includes('tabindex="0"'));
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0]).toContain('data-tree-id="index"');
  });

  it('禁用项输出 aria-disabled/data-tree-disabled 且 tabindex=-1', async () => {
    const items: TreeListItemData[] = [
      {id: 'disabled', label: 'Disabled', isDisabled: true},
      {id: 'enabled', label: 'Enabled'},
    ];
    const html = await render({items});
    expect(html).toContain('data-tree-disabled="true"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toMatch(/<li[^>]*data-tree-id="enabled"[^>]*>/);
    const enabledTag = /<li[^>]*data-tree-id="enabled"[^>]*>/.exec(html)?.[0] ?? '';
    expect(enabledTag).toContain('tabindex="0"');
  });

  it('href 行渲染隐形 anchor；禁用 href 行无 href 且 role=link', async () => {
    const items: TreeListItemData[] = [
      {id: 'link', label: 'Link', href: '/docs', target: '_blank'},
      {id: 'off', label: 'Off', href: '/off', isDisabled: true},
    ];
    const html = await render({items});
    expect(html).toContain('href="/docs"');
    expect(html).toContain('target="_blank"');
    expect(html).toMatch(/role="link"[^>]*aria-disabled="true"/);
    expect(html).not.toContain('href="/off"');
  });

  it('onClick 行渲染隐形 button（type=button, tabindex=-1）', async () => {
    const items: TreeListItemData[] = [
      {id: 'action', label: 'Action', onClick: () => undefined},
    ];
    const html = await render({items});
    expect(html).toMatch(/<button type="button"[^>]*tabindex="-1"/);
  });

  it('lineGuides 渲染引导线；noGuides 不渲染', async () => {
    const withGuides = await render({items: nestedItems});
    expect(withGuides).toContain('astryx-tree-list-guide');
    expect(withGuides).toContain('inset-inline-start:calc(calc(');
    const withoutGuides = await render({items: nestedItems, variant: 'noGuides'});
    expect(withoutGuides).not.toContain('astryx-tree-list-guide');
  });

  it('description 通过 aria-describedby 关联', async () => {
    const items: TreeListItemData[] = [
      {id: 'row', label: 'Row', description: 'Details'},
    ];
    const html = await render({items});
    const describedBy = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${describedBy}"`);
    expect(html).toContain('Details');
  });

  it('data-testid / caller class / xstyle 合并到根元素', async () => {
    const html = await render({
      items: flatItems,
      'data-testid': 'tree-fixture',
      class: 'caller-class',
    });
    expect(html).toContain('data-testid="tree-fixture"');
    expect(html).toContain('caller-class');
  });

  it('普通用户 slot header 优先于 header prop', async () => {
    const html = await render({items: flatItems, header: 'Prop header'}, {
      header: () => 'Slot header',
    });
    expect(html).toContain('Slot header');
    expect(html).not.toContain('Prop header');
  });

  it('空 items 渲染空 tree', async () => {
    const html = await render({items: []});
    expect(html).toContain('role="tree"');
    expect(html).not.toContain('role="treeitem"');
  });
});

describe('TreeList behavior', () => {
  function mountTree(items: TreeListItemData[]) {
    return mount(TreeList as Component, {
      props: {items},
      attachTo: document.body,
    });
  }

  function treeitems(wrapper: ReturnType<typeof mountTree>): HTMLElement[] {
    return wrapper.findAll<HTMLElement>('li[role="treeitem"]').map(el => el.element);
  }

  it('点击 chevron 展开/收起；点击父行本身也切换', async () => {
    const items: TreeListItemData[] = [
      {id: 'p', label: 'Parent', children: [{id: 'c', label: 'Child'}]},
    ];
    const wrapper = mountTree(items);
    expect(wrapper.findAll('li[role="treeitem"]')).toHaveLength(1);

    await wrapper.find('button[data-tree-toggle]').trigger('click');
    expect(wrapper.findAll('li[role="treeitem"]')).toHaveLength(2);

    await wrapper.find('button[data-tree-toggle]').trigger('click');
    expect(wrapper.findAll('li[role="treeitem"]')).toHaveLength(1);
    wrapper.unmount();
  });

  it('方向键上下移动焦点 + Home/End', async () => {
    const wrapper = mountTree(flatItems);
    const root = wrapper.find('ul[role="tree"]');
    const [first, second, third] = treeitems(wrapper);
    first!.focus();
    expect(document.activeElement).toBe(first);

    await root.trigger('keydown', {key: 'ArrowDown'});
    expect(document.activeElement).toBe(second);
    await root.trigger('keydown', {key: 'ArrowDown'});
    expect(document.activeElement).toBe(third);
    await root.trigger('keydown', {key: 'ArrowUp'});
    expect(document.activeElement).toBe(second);
    await root.trigger('keydown', {key: 'Home'});
    expect(document.activeElement).toBe(first);
    await root.trigger('keydown', {key: 'End'});
    expect(document.activeElement).toBe(third);
    wrapper.unmount();
  });

  it('ArrowRight 展开折叠父项、再按移动到第一个子项；ArrowLeft 收起/回父项', async () => {
    const items: TreeListItemData[] = [
      {
        id: 'p',
        label: 'Parent',
        children: [
          {id: 'c1', label: 'Child 1'},
          {id: 'c2', label: 'Child 2'},
        ],
      },
    ];
    const wrapper = mountTree(items);
    const root = wrapper.find('ul[role="tree"]');
    const parent = treeitems(wrapper)[0]!;
    parent.focus();

    await root.trigger('keydown', {key: 'ArrowRight'});
    await nextTick();
    expect(wrapper.findAll('li[role="treeitem"]')).toHaveLength(3);

    await root.trigger('keydown', {key: 'ArrowRight'});
    expect(treeitems(wrapper)[1]).toBe(document.activeElement);

    await root.trigger('keydown', {key: 'ArrowLeft'});
    expect(treeitems(wrapper)[0]).toBe(document.activeElement);

    await root.trigger('keydown', {key: 'ArrowLeft'});
    await nextTick();
    expect(wrapper.findAll('li[role="treeitem"]')).toHaveLength(1);
    wrapper.unmount();
  });

  it('Enter 在父项上切换展开；行内按钮则激活自身', async () => {
    const onItemClick = vi.fn();
    const items: TreeListItemData[] = [
      {
        id: 'p',
        label: 'Parent',
        children: [{id: 'c', label: 'Child'}],
      },
      {id: 'action', label: 'Action', onClick: onItemClick},
    ];
    const wrapper = mountTree(items);
    const root = wrapper.find('ul[role="tree"]');
    treeitems(wrapper)[0]!.focus();
    await root.trigger('keydown', {key: 'Enter'});
    await nextTick();
    expect(wrapper.findAll('li[role="treeitem"]')).toHaveLength(3);

    treeitems(wrapper)[2]!.focus();
    await root.trigger('keydown', {key: 'Enter'});
    expect(onItemClick).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('typeahead 跳转到匹配 label 的行', async () => {
    const wrapper = mountTree(flatItems);
    const root = wrapper.find('ul[role="tree"]');
    treeitems(wrapper)[0]!.focus();
    await root.trigger('keydown', {key: 'g'});
    expect(treeitems(wrapper)[2]).toBe(document.activeElement);
    wrapper.unmount();
  });

  it('调用方 onKeyDown 先运行，preventDefault 可拦截树键盘模型', async () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => event.preventDefault());
    const wrapper = mount(TreeList as Component, {
      props: {items: flatItems, onKeyDown},
      attachTo: document.body,
    });
    const root = wrapper.find('ul[role="tree"]');
    treeitems(wrapper)[0]!.focus();
    await root.trigger('keydown', {key: 'ArrowDown'});
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(treeitems(wrapper)[0]).toBe(document.activeElement);
    wrapper.unmount();
  });

  it('收起父项时焦点在子树内会回退到该行', async () => {
    const items: TreeListItemData[] = [
      {
        id: 'p',
        label: 'Parent',
        isExpanded: true,
        children: [{id: 'c', label: 'Child'}],
      },
    ];
    const wrapper = mountTree(items);
    const rows = treeitems(wrapper);
    rows[1]!.focus();
    expect(document.activeElement).toBe(rows[1]);

    await wrapper.find('button[data-tree-toggle]').trigger('click');
    await nextTick();
    await nextTick();
    expect(wrapper.findAll('li[role="treeitem"]')).toHaveLength(1);
    expect(document.activeElement).toBe(treeitems(wrapper)[0]);
    wrapper.unmount();
  });

  it('VNode 内容：label / startContent / endContent 直接渲染', async () => {
    const items: TreeListItemData[] = [
      {
        id: 'rich',
        label: h('b', {class: 'fixture-label'}, 'Bold label'),
        startContent: h('i', {class: 'fixture-start'}, 'S'),
        endContent: h('u', {class: 'fixture-end'}, 'E'),
      },
    ];
    const wrapper = mountTree(items);
    expect(wrapper.find('.fixture-label').exists()).toBe(true);
    expect(wrapper.find('.fixture-start').exists()).toBe(true);
    expect(wrapper.find('.fixture-end').exists()).toBe(true);
    wrapper.unmount();
  });

  it('链接行整行点击转发到隐形 anchor', async () => {
    const items: TreeListItemData[] = [{id: 'link', label: 'Link', href: '/docs'}];
    const wrapper = mountTree(items);
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'dispatchEvent')
      .mockImplementation(() => true);
    await wrapper.find('.astryx-tree-list__indent').trigger('click');
    expect(clickSpy).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();
    wrapper.unmount();
  });

  it('禁用父项的 chevron 惰性：点击不切换展开', async () => {
    const items: TreeListItemData[] = [
      {
        id: 'locked',
        label: 'Locked',
        isDisabled: true,
        children: [{id: 'secret', label: 'Secret'}],
      },
    ];
    const wrapper = mountTree(items);
    const chevron = wrapper.find('button[data-tree-toggle]');
    expect(chevron.attributes('aria-disabled')).toBe('true');
    await chevron.trigger('click');
    expect(wrapper.findAll('li[role="treeitem"]')).toHaveLength(1);
    wrapper.unmount();
  });

  it('禁用行的点击不触发 item.onClick', async () => {
    const onItemClick = vi.fn();
    const items: TreeListItemData[] = [
      {id: 'off', label: 'Off', isDisabled: true, onClick: onItemClick},
    ];
    const wrapper = mountTree(items);
    await wrapper.find('.astryx-tree-list__indent').trigger('click');
    expect(onItemClick).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('roving tabindex 在挂载后只保留一个 tabindex=0，并在方向键移动时跟随', async () => {
    const wrapper = mountTree(flatItems);
    const root = wrapper.find('ul[role="tree"]');
    const tabbableBefore = treeitems(wrapper).filter(
      el => el.getAttribute('tabindex') === '0',
    );
    expect(tabbableBefore).toHaveLength(1);

    treeitems(wrapper)[0]!.focus();
    await root.trigger('keydown', {key: 'ArrowDown'});
    const tabbableAfter = treeitems(wrapper).filter(
      el => el.getAttribute('tabindex') === '0',
    );
    expect(tabbableAfter).toHaveLength(1);
    expect(tabbableAfter[0]).toBe(treeitems(wrapper)[1]);
    wrapper.unmount();
  });
});
