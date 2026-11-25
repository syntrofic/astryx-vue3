// Copyright (c) Meta Platforms, Inc. and affiliates.
import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TableFooter from './TableFooter.vue';

describe('TableFooter', () => {
  it('SSR：裸 <tfoot class="astryx-table-footer">', async () => {
    const html = await renderToString(
      createSSRApp({render: () => h(TableFooter, {}, () => h('tr', {}, 'x'))}),
    );
    expect(html).toContain('<tfoot');
    expect(html).toContain('class="astryx-table-footer"');
  });

  it('attrs 透传', () => {
    const wrapper = mount(TableFooter, {attrs: {id: 'foot'}});
    expect(wrapper.attributes('id')).toBe('foot');
  });
});
