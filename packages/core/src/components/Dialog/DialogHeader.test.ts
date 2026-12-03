// Copyright (c) Meta Platforms, Inc. and affiliates.
// DialogHeader 测试：官方 SSR 结构 + 标题焦点/命名 + close 按钮 + 槽位。

import {afterEach, describe, expect, it} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Dialog from './Dialog.vue';
import DialogHeader from './DialogHeader.vue';

async function renderSSR(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({
    render: () => h(DialogHeader as Component, props),
  });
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

describe('DialogHeader (SSR)', () => {
  it('renders the official LayoutHeader shell and dialog-header row', async () => {
    const html = await renderSSR({title: 'Dialog title'});
    expect(html).toContain('astryx-layout__header-marker');
    expect(html).toContain('astryx-layout-header');
    expect(html).toContain('astryx-dialog-header');
    expect(html).toContain('astryx-dialog-header-title-block');
    expect(html).toContain('astryx-heading');
    expect(html).toContain('data-level="2"');
    expect(html).toContain('data-color="primary"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('data-autofocus="dialog-title"');
    expect(html).toContain('Dialog title');
    // 独立使用没有 Dialog 上下文：无 id / data-container。
    expect(html).not.toMatch(/<h2[^>]*\sid=/);
    expect(html).not.toContain('data-container');
  });

  it('renders subtitle as secondary small body text', async () => {
    const html = await renderSSR({title: 'Title', subtitle: 'Subtitle'});
    expect(html).toContain('data-type="body"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-color="secondary"');
    expect(html).toContain('Subtitle');
  });

  it('renders start and end content slots', async () => {
    const html = await renderSSR({
      title: 'Title',
      startContent: 'Back',
      endContent: 'Action',
    });
    expect(html).toContain('astryx-dialog-header-start-content');
    expect(html).toContain('astryx-dialog-header-end-content');
    expect(html).toContain('Back');
    expect(html).toContain('Action');
  });

  it('renders the divider data attribute only when requested', async () => {
    expect(await renderSSR({title: 'T'})).not.toContain('data-divider');
    expect(await renderSSR({title: 'T', hasDivider: true})).toContain('data-divider="true"');
  });

  it('applies edge compensation classes for end content', async () => {
    const html = await renderSSR({
      title: 'T',
      endContent: 'Action',
      endContentEdgeCompensation: 'all',
    });
    expect(html).toContain('astryx-dialog-header--end-block-comp');
    expect(html).toContain('astryx-dialog-header--end-inline-comp');
  });
});

describe('DialogHeader (client)', () => {
  it('renders a close button only when onOpenChange is provided', async () => {
    const withoutClose = mount(DialogHeader as Component, {
      props: {title: 'Title'},
    });
    expect(withoutClose.find('button').exists()).toBe(false);
    withoutClose.unmount();

    const onOpenChange = (next: boolean) => events.push(next);
    const events: boolean[] = [];
    const withClose = mount(DialogHeader as Component, {
      props: {title: 'Title', onOpenChange},
    });
    const button = withClose.find('button');
    expect(button.exists()).toBe(true);
    expect(button.attributes('aria-label')).toBe('Close');
    expect(button.attributes('data-variant')).toBe('ghost');
    expect(button.attributes('data-astryx-edge-comp')).toBe('');
    await button.trigger('click');
    expect(events).toEqual([false]);
    withClose.unmount();
  });

  it('names the parent Dialog and receives focus after opening', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true},
      slots: {default: () => h(DialogHeader, {title: 'Dialog title'})},
    });
    await flush();
    const dialog = document.body.querySelector('dialog')!;
    const heading = dialog.querySelector('h2')!;
    expect(heading.id).not.toBe('');
    expect(dialog.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(document.activeElement).toBe(heading);
    wrapper.unmount();
  });

  it('suppresses autofocus and the autofocus marker for inline previews', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true, isInline: true},
      slots: {default: () => h(DialogHeader, {title: 'Inline title'})},
    });
    await flush();
    const heading = document.body.querySelector<HTMLElement>('h2')!;
    expect(heading.hasAttribute('data-autofocus')).toBe(false);
    expect(document.activeElement).not.toBe(heading);
    wrapper.unmount();
  });

  it('renders custom slots for title and end content', async () => {
    const wrapper = mount(DialogHeader as Component, {
      props: {},
      slots: {
        title: '<span class="rich-title">Rich title</span>',
        'end-content': '<button type="button" class="end-action">More</button>',
      },
    });
    expect(wrapper.find('.rich-title').text()).toBe('Rich title');
    expect(wrapper.find('.end-action').exists()).toBe(true);
    wrapper.unmount();
  });
});
