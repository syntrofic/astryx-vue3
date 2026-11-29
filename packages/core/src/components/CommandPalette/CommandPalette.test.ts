// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file CommandPalette.test.ts
 * @output CommandPalette 的 SSR 冒烟 + 打开/搜索/过滤/分组/选中/键盘/aria 连线
 * @position 契约 §7：SSR 不抛错、稳定类、默认分支、关键交互（方向键/Enter/
 *   Escape/点击/hover）、受控值高亮、空态三分支、renderItem。
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {flushPromises, mount} from '@vue/test-utils';

import CommandPalette from './CommandPalette.vue';
import CommandPaletteGroup from './CommandPaletteGroup.vue';
import CommandPaletteItem from './CommandPaletteItem.vue';
import {createStaticSource} from '../Typeahead';
import type {SearchableItem} from '../Typeahead';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/CommandPalette/CommandPalette.vue'),
  'utf8',
);

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

const ITEMS: SearchableItem[] = [
  {id: 'home', label: 'Go home'},
  {id: 'settings', label: 'Settings'},
  {id: 'new-file', label: 'New file', auxiliaryData: {group: 'Actions'}},
  {id: 'open-file', label: 'Open file', auxiliaryData: {group: 'Actions'}},
];

const source = () => createStaticSource(ITEMS);

// ---------------------------------------------------------------------------
// SSR
// ---------------------------------------------------------------------------
async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({
    render: () => h(CommandPalette, {searchSource: {}, ...props} as never),
  });
  return stripComments(await renderToString(app));
}

describe('CommandPalette — SSR', () => {
  it('内联打开：Dialog 内联表面 + input/list/empty/footer 完整结构', async () => {
    const html = await renderSsr({isOpen: true, isInline: true});
    // Dialog 内联路径：无 <dialog>、无 open 属性
    expect(html).not.toContain('<dialog');
    expect(html).toContain('data-variant="standard"');
    // 稳定类：输入 / 列表 / 空态 / 底部
    expect(html).toContain('astryx-command-palette-input');
    expect(html).toContain('astryx-command-palette-list');
    expect(html).toContain('astryx-command-palette-empty');
    expect(html).toContain('astryx-command-palette-footer');
    // Layout 容器名（Dialog 语义）
    expect(html).toContain('data-container="dialog"');
    // 默认空态文案
    expect(html).toContain('Type to search');
    // 默认 Dialog 尺寸走内联变量（官方 width=640 / maxHeight=480）
    expect(html).toContain('--astryx-dialog-width:640px');
    expect(html).toContain('--astryx-dialog-max-height:480px');
    // 无障碍名
    expect(html).toContain('aria-label="Command palette"');
  });

  it('严格按上游忽略调用方默认 children，仍渲染面板自己的 Layout 外壳', async () => {
    const app = createSSRApp({
      render: () =>
        h(
          CommandPalette,
          {isOpen: true, isInline: true, searchSource: {}} as never,
          {
            default: () =>
              h(CommandPaletteGroup, {heading: 'Navigation'}, {
                default: () => [
                  h(CommandPaletteItem, {value: 'home'}, {default: () => 'Go Home'}),
                  h(CommandPaletteItem, {value: 'settings'}, {default: () => 'Open Settings'}),
                ],
              }),
          },
        ),
    });
    const html = stripComments(await renderToString(app));
    // 上游 `<Dialog {...rest}>…</Dialog>` 的显式 JSX children 覆盖 rest.children：
    // 组合内容只能放进 CommandPaletteList，不能放进 CommandPalette 根。
    expect(html).not.toContain('class="astryx-command-palette-group"');
    expect(html).not.toContain('Go Home');
    expect(html).not.toContain('Open Settings');
    expect(html).toContain('astryx-command-palette-input');
    expect(html).toContain('astryx-command-palette-list');
    expect(html).toContain('astryx-command-palette-footer');
  });

  it('模态打开/关闭：渲染原生 <dialog>（服务端关闭态）', async () => {
    const open = await renderSsr({isOpen: true});
    const closed = await renderSsr({isOpen: false});
    expect(open).toContain('<dialog');
    expect(closed).toContain('<dialog');
    expect(open).toContain('data-container="dialog"');
  });

  it('自定义空态文案 / label / 尺寸', async () => {
    const html = await renderSsr({
      isOpen: true,
      isInline: true,
      label: 'Quick actions',
      emptyBootstrapText: 'Start typing',
      width: '50%',
      maxHeight: 600,
    });
    expect(html).toContain('aria-label="Quick actions"');
    expect(html).toContain('Start typing');
    expect(html).toContain('--astryx-dialog-width:50%');
    expect(html).toContain('--astryx-dialog-max-height:600px');
  });

  it('SFC 不含自有样式声明（外壳由 Dialog + Layout 承担）', () => {
    expect(SFC_SOURCE).not.toMatch(/<style[\s\S]*?stylex/i);
    expect(SFC_SOURCE).toContain('TEMP-PENDING');
  });
});

// ---------------------------------------------------------------------------
// 客户端交互（内联路径，避免 jsdom 的 <dialog> 模态限制）
// ---------------------------------------------------------------------------
afterEach(() => {
  document.body.innerHTML = '';
});

async function mountPalette(props: Record<string, unknown> = {}) {
  const wrapper = mount(CommandPalette, {
    attachTo: document.body,
    props: {
      isOpen: true,
      isInline: true,
      searchSource: source(),
      ...props,
    },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
}

function inputEl(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('input');
}

function itemEls(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('[role="option"]');
}

describe('CommandPalette — 搜索与列表', () => {
  it('打开即 bootstrap：渲染条目；分组在前、未分组在后（与扁平顺序一致）', async () => {
    const wrapper = await mountPalette();
    const labels = itemEls(wrapper).map(el => el.text());
    expect(labels).toEqual(['New file', 'Open file', 'Go home', 'Settings']);
    // 分组标题
    const group = wrapper.find('.astryx-command-palette-group');
    expect(group.exists()).toBe(true);
    expect(group.find('.astryx-command-palette-group-heading').text()).toBe('Actions');
    wrapper.unmount();
  });

  it('有结果时 listbox + combobox + aria-controls 连线正确', async () => {
    const wrapper = await mountPalette();
    const list = wrapper.find('[role="listbox"]');
    expect(list.exists()).toBe(true);
    expect(list.attributes('aria-label')).toBe('Commands');
    const input = inputEl(wrapper);
    expect(input.attributes('role')).toBe('combobox');
    expect(input.attributes('aria-expanded')).toBe('true');
    expect(input.attributes('aria-autocomplete')).toBe('list');
    expect(input.attributes('aria-controls')).toBe(list.attributes('id'));
    wrapper.unmount();
  });

  it('输入过滤：只保留 label 匹配项', async () => {
    const wrapper = await mountPalette();
    await inputEl(wrapper).setValue('file');
    await flushPromises();
    await nextTick();
    expect(itemEls(wrapper).map(el => el.text())).toEqual(['New file', 'Open file']);
    wrapper.unmount();
  });

  it('查询无结果：空态显示 No results，listbox 语义撤销', async () => {
    const wrapper = await mountPalette();
    await inputEl(wrapper).setValue('zzzz');
    await flushPromises();
    await nextTick();
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false);
    await vi.waitFor(() => {
      expect(wrapper.find('.astryx-command-palette-empty').text()).toBe('No results');
    });
    wrapper.unmount();
  });

  it('bootstrap 无结果：空态显示 Type to search', async () => {
    const wrapper = mount(CommandPalette, {
      attachTo: document.body,
      props: {
        isOpen: true,
        isInline: true,
        searchSource: createStaticSource([]),
      },
    });
    await flushPromises();
    await nextTick();
    // 同上：bootstrap 空态依赖异步链，等最终态。
    await vi.waitFor(() => {
      expect(wrapper.find('.astryx-command-palette-empty').text()).toBe('Type to search');
    });
    wrapper.unmount();
  });

  it('自定义 emptySearchText / emptyBootstrapText', async () => {
    const wrapper = await mountPalette({
      emptyBootstrapText: 'Nothing yet',
      emptySearchText: 'No matches',
    });
    // 先看 bootstrap 空态分支需要空 source；这里验证搜索空态文案
    await inputEl(wrapper).setValue('zzzz');
    await flushPromises();
    await nextTick();
    expect(wrapper.find('.astryx-command-palette-empty').text()).toBe('No matches');
    wrapper.unmount();
  });
});

describe('CommandPalette — 键盘与选择', () => {
  it('ArrowDown 高亮首项并输出 aria-activedescendant', async () => {
    const wrapper = await mountPalette();
    const input = inputEl(wrapper);
    expect(input.attributes('aria-activedescendant')).toBeUndefined();
    await input.trigger('keydown', {key: 'ArrowDown'});
    await nextTick();
    const first = itemEls(wrapper)[0];
    expect(first?.attributes('data-highlighted')).toBe('highlighted');
    expect(input.attributes('aria-activedescendant')).toBe(first?.attributes('id'));
    wrapper.unmount();
  });

  it('方向键循环到末项与首项（不越过可选范围）', async () => {
    const wrapper = await mountPalette();
    const input = inputEl(wrapper);
    for (let i = 0; i < 4; i++) await input.trigger('keydown', {key: 'ArrowDown'});
    await nextTick();
    expect(input.attributes('aria-activedescendant')).toBe(itemEls(wrapper)[3]?.attributes('id'));
    for (let i = 0; i < 6; i++) await input.trigger('keydown', {key: 'ArrowUp'});
    await nextTick();
    expect(input.attributes('aria-activedescendant')).toBe(itemEls(wrapper)[0]?.attributes('id'));
    wrapper.unmount();
  });

  it('Enter 选中高亮项：emit valueChange + openChange(false)', async () => {
    const wrapper = await mountPalette();
    const input = inputEl(wrapper);
    await input.trigger('keydown', {key: 'ArrowDown'});
    await input.trigger('keydown', {key: 'Enter'});
    await nextTick();
    expect(wrapper.emitted('valueChange')?.[0]).toEqual(['new-file']);
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['new-file']);
    expect(wrapper.emitted('openChange')?.[0]).toEqual([false]);
    expect(wrapper.emitted('update:isOpen')?.[0]).toEqual([false]);
    wrapper.unmount();
  });

  it('Enter 在无高亮项时什么也不做', async () => {
    const wrapper = await mountPalette();
    await inputEl(wrapper).trigger('keydown', {key: 'Enter'});
    expect(wrapper.emitted('valueChange')).toBeUndefined();
    expect(wrapper.emitted('openChange')).toBeUndefined();
    wrapper.unmount();
  });

  it('PageDown 跳到末项、PageUp 跳到首项', async () => {
    const wrapper = await mountPalette();
    const input = inputEl(wrapper);
    await input.trigger('keydown', {key: 'PageDown'});
    await nextTick();
    expect(input.attributes('aria-activedescendant')).toBe(itemEls(wrapper)[3]?.attributes('id'));
    await input.trigger('keydown', {key: 'PageUp'});
    await nextTick();
    expect(input.attributes('aria-activedescendant')).toBe(itemEls(wrapper)[0]?.attributes('id'));
    wrapper.unmount();
  });

  it('内联预览 Escape 关闭；Home/End/空格不关闭也不选中', async () => {
    const wrapper = await mountPalette();
    const input = inputEl(wrapper);
    await input.trigger('keydown', {key: 'Home'});
    await input.trigger('keydown', {key: 'End'});
    await input.trigger('keydown', {key: ' '});
    expect(wrapper.emitted('openChange')).toBeUndefined();
    await input.trigger('keydown', {key: 'Escape'});
    expect(wrapper.emitted('openChange')?.[0]).toEqual([false]);
    wrapper.unmount();
  });

  it('点击条目：onSelect + 选中 + 关闭', async () => {
    const wrapper = await mountPalette();
    const settings = itemEls(wrapper).find(el => el.text() === 'Settings');
    expect(settings).toBeTruthy();
    await settings?.trigger('click');
    await nextTick();
    expect(wrapper.emitted('valueChange')?.[0]).toEqual(['settings']);
    expect(wrapper.emitted('openChange')?.[0]).toEqual([false]);
    wrapper.unmount();
  });

  it('hover 高亮同步 aria-activedescendant（mouseover 委托）', async () => {
    const wrapper = await mountPalette();
    const home = itemEls(wrapper).find(el => el.text() === 'Go home');
    expect(home).toBeTruthy();
    await home?.trigger('mouseover');
    await nextTick();
    expect(home?.attributes('data-highlighted')).toBe('highlighted');
    expect(inputEl(wrapper).attributes('aria-activedescendant')).toBe(home?.attributes('id'));
    wrapper.unmount();
  });
});

describe('CommandPalette — 受控值与 renderItem', () => {
  it('受控 value 在 bootstrap 后高亮选中项（无分组顺序下与扁平索引一致）', async () => {
    const wrapper = mount(CommandPalette, {
      attachTo: document.body,
      props: {
        isOpen: true,
        isInline: true,
        searchSource: createStaticSource(ITEMS.filter(item => item.auxiliaryData == null)),
        value: 'settings',
      },
    });
    await flushPromises();
    await nextTick();
    const input = inputEl(wrapper);
    const selected = itemEls(wrapper).find(el => el.text() === 'Settings');
    expect(input.attributes('aria-activedescendant')).toBe(selected?.attributes('id'));
    wrapper.unmount();
  });

  it('分组存在时受控高亮按官方语义用「原始结果顺序」的索引（逐项对齐官方实现）', async () => {
    // 官方 runSearch 用 items.findIndex（原始结果顺序）设置 combobox 索引，
    // 而 combobox 索引对应分组后的扁平顺序；这里逐项对齐官方行为。
    const wrapper = await mountPalette({value: 'settings'});
    const input = inputEl(wrapper);
    expect(input.attributes('aria-activedescendant')).toBe('v-0-item-1');
    wrapper.unmount();
  });

  it('renderItem(item, isSelected) 渲染自定义内容（分组保持）', async () => {
    const wrapper = await mountPalette({
      value: 'settings',
      renderItem: (item: SearchableItem, isSelected: boolean) =>
        `${item.label}${isSelected ? ' ✓' : ''}`,
    });
    const labels = itemEls(wrapper).map(el => el.text());
    expect(labels).toEqual(['New file', 'Open file', 'Go home', 'Settings ✓']);
    // 分组仍在
    expect(wrapper.find('.astryx-command-palette-group').exists()).toBe(true);
    wrapper.unmount();
  });

  it('renderItem 省略时渲染 item.label', async () => {
    const wrapper = await mountPalette();
    expect(itemEls(wrapper)[0]?.text()).toBe('New file');
    wrapper.unmount();
  });

  it('scope 插槽 item 优先于默认 label（Vue 增补）', async () => {
    const wrapper = mount(CommandPalette, {
      attachTo: document.body,
      props: {isOpen: true, isInline: true, searchSource: source()},
      slots: {
        item: ({item}: {item: SearchableItem}) => `[${item.id}]`,
      },
    });
    await flushPromises();
    await nextTick();
    expect(itemEls(wrapper).map(el => el.text())).toEqual([
      '[new-file]',
      '[open-file]',
      '[home]',
      '[settings]',
    ]);
    wrapper.unmount();
  });
});
