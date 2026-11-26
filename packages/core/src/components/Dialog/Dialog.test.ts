// Copyright (c) Meta Platforms, Inc. and affiliates.
// Dialog 测试：SSR 冒烟 + 变体 + 打开/关闭 + Escape/遮罩 + 焦点/滚动锁。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, ref, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Dialog from './Dialog.vue';
import DialogHeader from './DialogHeader.vue';

async function renderSSR(
  props: Record<string, unknown> = {},
  slot: string = 'Dialog content',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(Dialog as Component, props, {
        default: () => h('div', {class: 'content'}, slot),
      }),
  });
  return renderToString(app);
}

function dialogEl(): HTMLDialogElement | null {
  return document.body.querySelector<HTMLDialogElement>('dialog.astryx-dialog');
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

function isOpenAttr(el: HTMLElement | null): boolean {
  return el?.hasAttribute('open') ?? false;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('Dialog (SSR)', () => {
  it('renders the native dialog with stable class and variant data', async () => {
    const html = await renderSSR({isOpen: true});
    expect(html).toContain('<dialog');
    expect(html).toContain('class="astryx-dialog"');
    expect(html).toContain('data-variant="standard"');
    expect(html).toContain('data-astryx-layer-root');
    // 服务端/水合首帧不标记打开态（与官方 isHydrating 一致）。
    expect(html).not.toContain('astryx-dialog--open');
    // 服务端不打开模态：无 open / aria-modal
    expect(html).not.toContain('aria-modal');
    expect(html).not.toMatch(/<dialog[^>]*\sopen/);
    // 动态尺寸走内联 CSS 变量（ADR-4）
    expect(html).toContain('--astryx-dialog-width:400px');
    expect(html).toContain('--astryx-dialog-max-height:75dvh');
    expect(html).toContain('Dialog content');
  });

  it('reflects purpose=required as role=alertdialog', async () => {
    const html = await renderSSR({isOpen: true, purpose: 'required'});
    expect(html).toContain('role="alertdialog"');
  });

  it('renders fullscreen variant without sizing variables', async () => {
    const html = await renderSSR({isOpen: true, variant: 'fullscreen'});
    expect(html).toContain('data-variant="fullscreen"');
    expect(html).not.toContain('--astryx-dialog-width');
  });

  it('renders position offsets as inline CSS variables', async () => {
    const html = await renderSSR({isOpen: true, position: {top: 10, start: '5%'}});
    expect(html).toContain('--astryx-dialog-top:10px');
    expect(html).toContain('--astryx-dialog-inset-inline-start:5%');
    expect(html).toContain('--astryx-dialog-inset-inline-end:auto');
    expect(html).toContain('--astryx-dialog-bottom:auto');
  });

  it('renders the inline preview path without a dialog element', async () => {
    const html = await renderSSR({isOpen: true, isInline: true});
    expect(html).not.toMatch(/<dialog\s+class=/);
    expect(html).toContain('astryx-dialog');
    expect(html).toContain('data-variant="standard"');
    expect(html).not.toContain('data-astryx-layer-root');
  });

  it('forwards aria attributes and consumer className', async () => {
    const html = await renderSSR({
      isOpen: true,
      'aria-label': 'Settings',
      'aria-describedby': 'desc',
      className: 'custom-dialog',
    });
    expect(html).toContain('aria-label="Settings"');
    expect(html).toContain('aria-describedby="desc"');
    expect(html).toContain('custom-dialog');
  });
});

describe('Dialog (client)', () => {
  it('opens the native dialog after mount and sets modal ARIA', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const el = dialogEl();
    expect(el).not.toBeNull();
    expect(isOpenAttr(el)).toBe(true);
    expect(el?.getAttribute('aria-modal')).toBe('true');
    wrapper.unmount();
  });

  it('reports openChange(false) on Escape for purpose=info', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    expect(wrapper.emitted('update:isOpen')?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('swallows Escape for purpose=required (block)', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true, purpose: 'required'},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(wrapper.emitted('openChange')).toBeUndefined();
    wrapper.unmount();
  });

  it('closes on a backdrop press for purpose=info only', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const el = dialogEl()!;
    el.dispatchEvent(new Event('pointerdown', {bubbles: true}));
    el.dispatchEvent(new Event('pointerup', {bubbles: true}));
    el.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await flush();
    expect(wrapper.emitted('openChange')?.at(-1)).toEqual([false]);
    wrapper.unmount();
  });

  it('does not close on backdrop press for purpose=form', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true, purpose: 'form'},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const el = dialogEl()!;
    el.dispatchEvent(new Event('pointerdown', {bubbles: true}));
    el.dispatchEvent(new Event('pointerup', {bubbles: true}));
    el.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await flush();
    expect(wrapper.emitted('openChange')).toBeUndefined();
    wrapper.unmount();
  });

  it('focuses the header title after opening and names the dialog', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true},
      slots: {
        default: () => h(DialogHeader, {title: 'Dialog title'}),
      },
    });
    await flush();
    const el = dialogEl()!;
    const heading = el.querySelector('h2')!;
    expect(heading).not.toBeNull();
    expect(heading.id).not.toBe('');
    expect(el.getAttribute('aria-labelledby')).toBe(heading.id);
    expect(document.activeElement).toBe(heading);
    wrapper.unmount();
  });

  it('does not override a consumer-provided accessible name', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true, 'aria-label': 'Consumer name'},
      slots: {default: () => h(DialogHeader, {title: 'Dialog title'})},
    });
    await flush();
    const el = dialogEl()!;
    expect(el.getAttribute('aria-label')).toBe('Consumer name');
    expect(el.hasAttribute('aria-labelledby')).toBe(false);
    wrapper.unmount();
  });

  it('returns focus to the opener on close', async () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    await wrapper.setProps({isOpen: false});
    await flush();
    expect(isOpenAttr(dialogEl())).toBe(false);
    expect(document.activeElement).toBe(opener);
    wrapper.unmount();
  });

  it('locks page scroll while a modal dialog is open', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    expect(document.documentElement.style.overflow || document.body.style.overflow).toBe('hidden');
    await wrapper.setProps({isOpen: false});
    await flush();
    expect(document.documentElement.style.overflow || document.body.style.overflow).not.toBe('hidden');
    wrapper.unmount();
  });

  it('does not lock scroll for the inline preview path', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true, isInline: true},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    expect(document.body.querySelector('dialog')).toBeNull();
    expect(document.documentElement.style.overflow || document.body.style.overflow).not.toBe('hidden');
    wrapper.unmount();
  });

  it('renders nothing in the inline path while closed', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: false, isInline: true},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    expect(wrapper.find('.astryx-dialog').exists()).toBe(false);
    wrapper.unmount();
  });

  it('keeps the controlled state authoritative (no local flip)', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(isOpenAttr(dialogEl())).toBe(true);
    wrapper.unmount();
  });
});

describe('Dialog doc examples', () => {
  it('supports v-model:is-open style two-way binding', async () => {
    const open = ref(true);
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            Dialog as Component,
            {
              isOpen: open.value,
              'onUpdate:isOpen': (next: boolean) => {
                open.value = next;
              },
            },
            {default: () => h('div', 'Body')},
          );
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    expect(isOpenAttr(dialogEl())).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(open.value).toBe(false);
    expect(isOpenAttr(dialogEl())).toBe(false);
    wrapper.unmount();
  });

  it('exposes the root dialog element through defineExpose', async () => {
    const wrapper = mount(Dialog, {
      attachTo: document.body,
      props: {isOpen: true},
      slots: {default: '<div>Body</div>'},
    });
    await flush();
    const exposed = wrapper.vm as unknown as {el: HTMLDialogElement | null};
    expect(exposed.el).not.toBeNull();
    expect(exposed.el?.className).toContain('astryx-dialog');
    wrapper.unmount();
  });
});

describe('useImperativeDialog', () => {
  it('shows content imperatively, replaces it on a second show, and hides', async () => {
    const {useImperativeDialog} = await import('./useImperativeDialog');
    type ImperativeDialogReturn = import('./useImperativeDialog').ImperativeDialogReturn;
    let api: ImperativeDialogReturn | null = null;
    const Host = defineComponent({
      setup() {
        api = useImperativeDialog({width: 320});
        return () => h('div', [api!.element.value]);
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    await flush();
    const dialog = api as unknown as ImperativeDialogReturn;
    expect(dialog.isOpen.value).toBe(false);

    // show() 打开并渲染内容（官方：content + options 合并进既有 options）。
    dialog.show(h('div', {class: 'first-body'}, 'First'));
    await flush();
    expect(dialog.isOpen.value).toBe(true);
    expect(dialogEl()?.textContent).toContain('First');
    expect(dialogEl()?.style.getPropertyValue('--astryx-dialog-width')).toBe('320px');

    // 打开状态下再次 show 替换内容；options 继续合并（width 保持）。
    dialog.show(h('div', {class: 'second-body'}, 'Second'));
    await flush();
    expect(dialogEl()?.textContent).toContain('Second');
    expect(dialogEl()?.textContent).not.toContain('First');
    expect(dialogEl()?.style.getPropertyValue('--astryx-dialog-width')).toBe('320px');

    // Escape → Dialog emit openChange(false) → hook 同步 isOpen=false。
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(dialog.isOpen.value).toBe(false);

    // hide() 关闭。
    dialog.show(h('div', 'Again'));
    await flush();
    expect(dialog.isOpen.value).toBe(true);
    dialog.hide();
    await flush();
    expect(dialog.isOpen.value).toBe(false);
    wrapper.unmount();
  });
});

void vi;
