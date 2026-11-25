// Copyright (c) Meta Platforms, Inc. and affiliates.
import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TableSelectionToolbar from './TableSelectionToolbar.vue';

const selection = {
  selectedKeys: new Set(['1']),
  selectedCount: 3,
  hasSelection: true,
  clearSelection: () => {},
};

describe('TableSelectionToolbar', () => {
  it('无选择时渲染 null（官方早退）', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(TableSelectionToolbar, {
            selection: {selectedKeys: new Set<string>(), selectedCount: 0, hasSelection: false, clearSelection: () => {}},
          }),
      }),
    );
    expect(html.replace(/<!--(v-if)?-->/g, '')).toBe('');
  });

  it('SSR：Section(muted) + role=toolbar + 选中计数 + Unselect All', async () => {
    const html = await renderToString(
      createSSRApp({render: () => h(TableSelectionToolbar, {selection})}),
    );
    expect(html).toContain('data-variant="muted"');
    expect(html).toContain('role="toolbar"');
    expect(html).toContain('aria-label="Bulk actions"');
    expect(html).toContain('aria-orientation="horizontal"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('3 selected');
    expect(html).toContain('Unselect All');
  });

  it('label / clearLabel / size / variant 覆盖', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(TableSelectionToolbar, {
            selection,
            label: 'Bulk',
            clearLabel: 'Clear',
            size: 'md',
            variant: 'transparent',
          }),
      }),
    );
    expect(html).toContain('aria-label="Bulk"');
    expect(html).toContain('Clear');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('data-variant="transparent"');
  });

  it('renderSelectionLabel 覆盖计数文案', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(TableSelectionToolbar, {
            selection,
            renderSelectionLabel: (count: number) => `${count} rows`,
          }),
      }),
    );
    expect(html).toContain('3 rows');
  });

  it('清除按钮调用 selection.clearSelection', async () => {
    let cleared = 0;
    const wrapper = mount(TableSelectionToolbar, {
      props: {
        selection: {
          selectedKeys: new Set(['1']),
          selectedCount: 1,
          hasSelection: true,
          clearSelection: () => {
            cleared++;
          },
        },
      },
    });
    const button = wrapper.findAll('button').at(-1);
    await button?.trigger('click');
    expect(cleared).toBe(1);
  });
});
