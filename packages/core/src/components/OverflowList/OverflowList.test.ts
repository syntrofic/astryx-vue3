// Copyright (c) Meta Platforms, Inc. and affiliates.

/** @file OverflowList.test.ts — SSR 结构 + 测量（jsdom 下 resize 不触发的兜底）用例。 */

import {describe, expect, it} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import OverflowList from './OverflowList.vue';

function item(text: string) {
  return h('span', {class: 'item'}, text);
}

async function ssr(props: Record<string, unknown>, children = [item('a'), item('b')]) {
  return renderToString(
    createSSRApp({render: () => h(OverflowList, props as never, () => children)}),
  );
}

describe('OverflowList', () => {
  it('SSR：隐藏测量容器 + 可见容器，两处都渲染全部子项', async () => {
    const html = await ssr({});
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('inert');
    expect(html).toContain('class="astryx-overflow-list');
    expect(html.match(/<span class="item">a<\/span>/g)).toHaveLength(2);
    expect(html.match(/<span class="item">b<\/span>/g)).toHaveLength(2);
  });

  it('gap 反射为内部 gap 类', async () => {
    const html = await ssr({gap: 1});
    expect(html).toContain('astryx-overflow-list__1');
    const half = await ssr({gap: 0.5});
    expect(half).toContain('astryx-overflow-list__0-5');
  });

  it('#overflow 插槽在隐藏容器的测量副本中渲染', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(
            OverflowList,
            {},
            {
              default: () => [item('a')],
              overflow: (slotProps: {items: unknown[]}) =>
                h('span', {class: 'indicator'}, `+${slotProps.items.length}`),
            },
          ),
      }),
    );
    expect(html).toContain('indicator');
    expect(html).toContain('+1');
  });
});
