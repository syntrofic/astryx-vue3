// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file useTopNavPanel.test.ts
 * @output 锚点解析回归：组件实例（自定义 link 组件场景）不被丢弃（G28 同族）
 */

import {describe, expect, it} from 'vitest';
import {defineComponent, h, nextTick} from 'vue';
import {mount} from '@vue/test-utils';
import {useTopNavPanel, type UseTopNavPanelOptions} from './useTopNavPanel';

let panel!: ReturnType<typeof useTopNavPanel>;

function mountPanel(options: Partial<UseTopNavPanelOptions> = {}) {
  const Harness = defineComponent({
    setup() {
      panel = useTopNavPanel({layerId: 'test-layer', ...options});
      return () => h('div');
    },
  });
  return mount(Harness);
}

describe('useTopNavPanel 锚点解析', () => {
  it('元素锚点原样保留', () => {
    mountPanel();
    const element = document.createElement('button');
    panel.setAnchorEl(element);
    expect(panel.anchorEl.value).toBe(element);
  });

  it('组件实例锚点经 resolveAnchor 解析出根元素（不被丢弃）', async () => {
    mountPanel();
    const Child = defineComponent({
      setup() {
        return () => h('button', {class: 'custom-link'}, 'Home');
      },
    });
    const Host = defineComponent({
      components: {Child},
      setup() {
        return () => h('div', [h(Child)]);
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await nextTick();
    const instance = wrapper.findComponent(Child).vm;
    panel.setAnchorEl(instance);
    expect(panel.anchorEl.value).toBe(wrapper.find('.custom-link').element);
    wrapper.unmount();
  });

  it('非元素 / null 锚点回落为 null（保留原防御）', () => {
    mountPanel();
    panel.setAnchorEl(null);
    expect(panel.anchorEl.value).toBeNull();
    panel.setAnchorEl({notAnElement: true} as never);
    expect(panel.anchorEl.value).toBeNull();
  });
});
