// Copyright (c) Meta Platforms, Inc. and affiliates.
// TypeaheadItem 测试：SSR 结构 / description / element 优先 / disabled。

import {describe, expect, it} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import TypeaheadItem from './TypeaheadItem.vue';

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(TypeaheadItem as Component, {
        item: {id: '1', label: 'Jane Doe'},
        ...props,
      }),
  });
  return renderToString(app);
}

describe('TypeaheadItem', () => {
  it('SSR renders the typeahead item DOM', async () => {
    const html = await render();
    expect(html).toContain('astryx-typeahead-item');
    expect(html).toContain('Jane Doe');
  });

  it('renders description in its own span', async () => {
    const html = await render({description: 'Engineer'});
    expect(html).toContain('astryx-typeahead-item__description');
    expect(html).toContain('Engineer');
  });

  it('renders item.element in place of the default content', async () => {
    const html = await render({
      item: {id: '1', label: 'Jane Doe', element: h('mark', null, 'custom')},
    });
    expect(html).toContain('<mark>custom</mark>');
    expect(html).not.toContain('Jane Doe');
  });

  it('isDisabled maps to the disabled style state (no data attr in DOM)', async () => {
    const html = await render({isDisabled: true});
    expect(html).toContain('astryx-typeahead-item');
    expect(html).not.toContain('data-disabled');
  });
});
