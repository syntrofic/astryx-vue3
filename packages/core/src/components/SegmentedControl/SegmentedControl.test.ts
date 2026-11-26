// Copyright (c) Meta Platforms, Inc. and affiliates.
// SegmentedControl 测试：SSR 结构 / size / layout / 禁用 / item radio 语义 /
// 点击选择 / 方向键与 Home-End / roving tabindex / v-model:value。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import SegmentedControl from './SegmentedControl.vue';
import SegmentedControlItem from './SegmentedControlItem.vue';

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(SegmentedControl as Component, props, slots),
  });
  return renderToString(app);
}

function mountControl(props: Record<string, unknown> = {}) {
  return mount(SegmentedControl as Component, {
    props,
    slots: {
      default: () => [
        h(SegmentedControlItem as Component, {value: 'grid', label: 'Grid'}),
        h(SegmentedControlItem as Component, {value: 'list', label: 'List'}),
        h(SegmentedControlItem as Component, {value: 'table', label: 'Table'}),
      ],
    },
    attachTo: document.body,
  });
}

describe('SegmentedControl', () => {
  it('SSR 渲染 radiogroup：稳定类 + data-size + aria-label', async () => {
    const html = await render({value: 'grid', label: 'View mode'});
    expect(html).toContain('<div');
    expect(html).toContain('astryx-segmented-control');
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-label="View mode"');
    expect(html).toContain('data-size="md"');
  });

  it('每个 size 反射 data-size', async () => {
    for (const size of ['sm', 'md', 'lg']) {
      const html = await render({value: 'x', label: 'L', size});
      expect(html, size).toContain(`data-size="${size}"`);
    }
  });

  it('layout=fill 带内部修饰类', async () => {
    const html = await render({value: 'x', label: 'L', layout: 'fill'});
    expect(html).toContain('astryx-segmented-control--fill');
  });

  it('isDisabled：aria-disabled + disabled 修饰类', async () => {
    const html = await render({value: 'x', label: 'L', isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('astryx-segmented-control--disabled');
  });

  it('item 渲染 radio 语义（aria-checked 双值、tabindex、data-value）', () => {
    const wrapper = mountControl({value: 'grid', label: 'View mode'});
    const items = wrapper.findAll('[role="radio"]');
    expect(items.length).toBe(3);
    expect(items[0]!.attributes('aria-checked')).toBe('true');
    expect(items[0]!.attributes('tabindex')).toBe('0');
    expect(items[1]!.attributes('aria-checked')).toBe('false');
    expect(items[1]!.attributes('tabindex')).toBe('-1');
    expect(items[0]!.attributes('data-value')).toBe('grid');
    expect(items[0]!.classes()).toContain('astryx-segmented-control-item');
    expect(items[0]!.attributes('data-selected')).toBe('selected');
  });

  it('点击未选中项触发 onChange(value) 与 update:value', async () => {
    const onChange = vi.fn();
    const wrapper = mountControl({value: 'grid', label: 'L', onChange});
    await wrapper.findAll('[role="radio"]')[1]!.trigger('click');
    expect(onChange).toHaveBeenCalledWith('list');
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['list']);
  });

  it('点击已选中项不触发 onChange', async () => {
    const onChange = vi.fn();
    const wrapper = mountControl({value: 'grid', label: 'L', onChange});
    await wrapper.findAll('[role="radio"]')[0]!.trigger('click');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('consumer onClick preventDefault 阻止选中', async () => {
    const onChange = vi.fn();
    const onClick = (event: MouseEvent) => event.preventDefault();
    const wrapper = mount(SegmentedControl as Component, {
      props: {value: 'grid', label: 'L', onChange},
      slots: {
        default: () => [
          h(SegmentedControlItem as Component, {value: 'grid', label: 'Grid'}),
          h(SegmentedControlItem as Component, {value: 'list', label: 'List', onClick}),
        ],
      },
      attachTo: document.body,
    });
    await wrapper.findAll('[role="radio"]')[1]!.trigger('click');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ArrowRight/ArrowLeft 移动焦点并选中（selection-follows-focus）', async () => {
    const onChange = vi.fn();
    // SegmentedControl is controlled, as upstream: roving tabindex follows the
    // rendered checked segment only after the parent applies onChange. A frozen
    // `value` prop would keep the stop on the old segment by design.
    const wrapper = mountControl({
      value: 'grid',
      label: 'L',
      onChange: (next: string) => {
        onChange(next);
        void wrapper.setProps({value: next});
      },
    });
    // 等 hook 的 mount 后 tab stop 修复完成（官方在 commit 后修复，Vue 用 nextTick）。
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    const items = wrapper.findAll('[role="radio"]');
    (items[0]!.element as HTMLElement).focus();
    await items[0]!.trigger('keydown', {key: 'ArrowRight'});
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(document.activeElement).toBe(items[1]!.element);
    expect(onChange).toHaveBeenCalledWith('list');
    expect(items[1]!.attributes('tabindex')).toBe('0');
    expect(items[0]!.attributes('tabindex')).toBe('-1');
  });

  it('Home / End 跳到首尾（wrap 语义）', async () => {
    const wrapper = mountControl({value: 'grid', label: 'L'});
    const items = wrapper.findAll('[role="radio"]');
    (items[1]!.element as HTMLElement).focus();
    await wrapper.find('[role="radiogroup"]').trigger('keydown', {key: 'End'});
    expect(document.activeElement).toBe(items[2]!.element);
    await wrapper.find('[role="radiogroup"]').trigger('keydown', {key: 'Home'});
    expect(document.activeElement).toBe(items[0]!.element);
  });

  it('isLabelHidden 时 aria-label 使用 label，不渲染 label 文本', () => {
    const wrapper = mount(SegmentedControl as Component, {
      props: {value: 'grid', label: 'L'},
      slots: {
        default: () => [
          h(SegmentedControlItem as Component, {value: 'grid', label: 'Grid', isLabelHidden: true}),
        ],
      },
      attachTo: document.body,
    });
    const item = wrapper.find('[role="radio"]');
    expect(item.attributes('aria-label')).toBe('Grid');
    expect(item.text()).toBe('');
  });

  it('单个 item isDisabled：aria-disabled + data-astryx-segment-disabled', () => {
    const wrapper = mount(SegmentedControl as Component, {
      props: {value: 'grid', label: 'L'},
      slots: {
        default: () => [
          h(SegmentedControlItem as Component, {value: 'grid', label: 'Grid'}),
          h(SegmentedControlItem as Component, {value: 'list', label: 'List', isDisabled: true}),
        ],
      },
      attachTo: document.body,
    });
    const disabled = wrapper.findAll('[role="radio"]')[1]!;
    expect(disabled.attributes('aria-disabled')).toBe('true');
    expect(disabled.attributes('data-astryx-segment-disabled')).toBe('');
  });
});
