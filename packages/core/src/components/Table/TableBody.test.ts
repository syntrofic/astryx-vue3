// Copyright (c) Meta Platforms, Inc. and affiliates.
import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TableBody from './TableBody.vue';

describe('TableBody', () => {
  it('SSR：裸 <tbody class="astryx-table-body">（无 Table 上下文）', async () => {
    const html = await renderToString(
      createSSRApp({render: () => h(TableBody, {}, () => h('tr', {}, 'x'))}),
    );
    expect(html).toContain('<tbody');
    expect(html).toContain('class="astryx-table-body"');
    expect(html).not.toContain('data-density');
  });

  it('冻结 / 透传 attrs 到 tbody', () => {
    const wrapper = mount(TableBody, {
      attrs: {id: 'body', 'data-testid': 'b', role: 'rowgroup'},
      slots: {default: () => 'x'},
    });
    expect(wrapper.attributes('id')).toBe('body');
    expect(wrapper.attributes('data-testid')).toBe('b');
  });
});
