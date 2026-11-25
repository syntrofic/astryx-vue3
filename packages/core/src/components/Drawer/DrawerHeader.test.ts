// Copyright (c) Meta Platforms, Inc. and affiliates.
// DrawerHeader 测试：官方 SSR 结构 + close 按钮 + 槽位（不抢焦点、不命名）。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Drawer from './Drawer.vue';
import DrawerHeader from './DrawerHeader.vue';

async function renderSSR(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(DrawerHeader as Component, props)});
  return renderToString(app);
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('DrawerHeader (SSR)', () => {
  it('renders the official LayoutHeader shell and drawer-header row', async () => {
    const html = await renderSSR({title: 'Drawer title'});
    expect(html).toContain('class="astryx-layout-header"');
    expect(html).toContain('astryx-drawer-header');
    expect(html).toContain('astryx-drawer-header-title-block');
    expect(html).toContain('astryx-heading');
    expect(html).toContain('data-level="2"');
    expect(html).toContain('Drawer title');
    // 与 DialogHeader 不同：不移动焦点、不命名 drawer。
    expect(html).not.toContain('data-autofocus');
    expect(html).not.toContain('tabindex="-1"');
  });

  it('renders subtitle and slots', async () => {
    const html = await renderSSR({
      title: 'Title',
      subtitle: 'Subtitle',
      startContent: 'Back',
      endContent: 'Action',
    });
    expect(html).toContain('data-type="body"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-color="secondary"');
    expect(html).toContain('Subtitle');
    expect(html).toContain('astryx-drawer-header-start-content');
    expect(html).toContain('astryx-drawer-header-end-content');
  });

  it('renders divider data attribute only when requested', async () => {
    expect(await renderSSR({title: 'T'})).not.toContain('data-divider');
    expect(await renderSSR({title: 'T', hasDivider: true})).toContain('data-divider="true"');
  });

  it('applies edge compensation classes', async () => {
    const html = await renderSSR({
      title: 'T',
      endContent: 'Action',
      endContentEdgeCompensation: 'all',
    });
    expect(html).toContain('astryx-drawer-header--end-block-comp');
    expect(html).toContain('astryx-drawer-header--end-inline-comp');
  });
});

describe('DrawerHeader (client)', () => {
  it('renders the close button only with onOpenChange and reports false', async () => {
    const withoutClose = mount(DrawerHeader as Component, {props: {title: 'T'}});
    expect(withoutClose.find('button').exists()).toBe(false);
    withoutClose.unmount();

    const events: boolean[] = [];
    const wrapper = mount(DrawerHeader as Component, {
      props: {title: 'T', onOpenChange: (next: boolean) => events.push(next)},
    });
    const button = wrapper.find('button');
    expect(button.exists()).toBe(true);
    expect(button.attributes('aria-label')).toBe('Close');
    expect(button.attributes('data-variant')).toBe('ghost');
    await button.trigger('click');
    expect(events).toEqual([false]);
    wrapper.unmount();
  });

  it('does not move focus when mounted inside an open drawer', async () => {
    const wrapper = mount(Drawer, {
      attachTo: document.body,
      props: {isOpen: true, label: 'Details'},
      slots: {default: () => h(DrawerHeader, {title: 'Details'})},
    });
    await flush();
    const heading = document.body.querySelector('h2')!;
    expect(heading).not.toBeNull();
    expect(document.activeElement).not.toBe(heading);
    wrapper.unmount();
  });
});
