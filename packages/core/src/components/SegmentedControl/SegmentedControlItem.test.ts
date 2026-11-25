// Copyright (c) Meta Platforms, Inc. and affiliates.
// SegmentedControlItem 测试：必须位于 SegmentedControl 内（与官方一致）。

import {describe, expect, it} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import SegmentedControl from './SegmentedControl.vue';
import SegmentedControlItem from './SegmentedControlItem.vue';
import {useSegmentedControlContext} from './SegmentedControlContext';

describe('SegmentedControlItem', () => {
  it('在 SegmentedControl 外渲染会抛错（官方行为）', () => {
    expect(() =>
      mount(SegmentedControlItem as Component, {props: {value: 'x', label: 'X'}}),
    ).toThrow(/must be used within SegmentedControl/);
    expect(() => useSegmentedControlContext()).toThrow(/must be used within SegmentedControl/);
  });

  it('radio 语义与选中/禁用反射（组合渲染）', async () => {
    const app = createSSRApp({
      render: () =>
        h(SegmentedControl as Component, {value: 'grid', label: 'L'}, () => [
          h(SegmentedControlItem as Component, {value: 'grid', label: 'Grid'}),
          h(SegmentedControlItem as Component, {value: 'list', label: 'List', isDisabled: true}),
        ]),
    });
    const html = await renderToString(app);
    expect(html).toContain('role="radio"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain('data-astryx-segment-disabled');
    expect(html).toContain('astryx-segmented-control-item');
  });
});
