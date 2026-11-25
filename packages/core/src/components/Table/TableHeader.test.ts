// Copyright (c) Meta Platforms, Inc. and affiliates.
import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TableHeader from './TableHeader.vue';

describe('TableHeader', () => {
  it('SSR：裸 <thead class="astryx-table-header">', async () => {
    const html = await renderToString(
      createSSRApp({render: () => h(TableHeader, {}, () => h('tr', {}, 'x'))}),
    );
    expect(html).toContain('<thead');
    expect(html).toContain('class="astryx-table-header"');
  });

  it('attrs 透传', () => {
    const wrapper = mount(TableHeader, {
      attrs: {id: 'head'},
      slots: {default: () => 'x'},
    });
    expect(wrapper.attributes('id')).toBe('head');
  });
});
