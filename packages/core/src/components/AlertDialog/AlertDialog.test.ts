// Copyright (c) Meta Platforms, Inc. and affiliates.
// AlertDialog 测试：SSR 结构/ARIA 连线 + 动作/取消 + Escape + 遮罩不可关。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import AlertDialog from './AlertDialog.vue';

const BASE = {
  isOpen: true,
  title: 'Delete item?',
  description: 'This action cannot be undone.',
  actionLabel: 'Delete',
  // 官方 `onAction` 是必填 prop（alert dialog 没有动作无意义）。
  onAction: () => {},
};

async function renderSSR(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({
    render: () => h(AlertDialog as Component, {...BASE, ...props}),
  });
  return renderToString(app);
}

function dialogEl(): HTMLDialogElement | null {
  return document.body.querySelector<HTMLDialogElement>('dialog');
}

async function flush(): Promise<void> {
  await nextTick();
  await nextTick();
  await nextTick();
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('AlertDialog (SSR)', () => {
  it('renders role=alertdialog with labelledby/describedby wiring', async () => {
    const html = await renderSSR();
    expect(html).toContain('role="alertdialog"');
    expect(html).toContain('data-variant="standard"');
    expect(html).toContain('astryx-alert-dialog');
    expect(html).toContain('aria-labelledby="');
    expect(html).toContain('aria-describedby="');
    expect(html).toContain('astryx-alert-dialog-title');
    expect(html).toContain('astryx-alert-dialog-description');
    expect(html).toContain('Delete item?');
    expect(html).toContain('This action cannot be undone.');
    // 动作按钮：ghost cancel + destructive action；cancel 是初始焦点目标。
    expect(html).toContain('data-autofocus="true"');
    expect(html).toContain('data-variant="ghost"');
    expect(html).toContain('data-variant="destructive"');
    expect(html).toContain('Cancel');
    expect(html).toContain('Delete');
    // 官方 Layout 结构被复刻（区分：header 不存在，content/footer 直接子节点）。
    expect(html).toContain('astryx-layout');
    expect(html).toContain('data-height="fill"');
    expect(html).toContain('data-container="dialog"');
    expect(html).toContain('astryx-stack');
  });

  it('keeps inline labels and description on the outermost preview element', async () => {
    const wrapper = document.createElement('div');
    wrapper.innerHTML = await renderSSR({isInline: true});
    const root = wrapper.firstElementChild!;
    expect(root.classList.contains('astryx-dialog')).toBe(true);
    for (const attr of ['aria-labelledby', 'aria-describedby']) {
      const id = root.getAttribute(attr);
      expect(id).toBeTruthy();
      expect(root.querySelector(`[id="${id}"]`)).not.toBeNull();
    }
  });

  it('resolves title/description id references to existing elements', async () => {
    const html = await renderSSR();
    const labelledBy = /aria-labelledby="([^"]+)"/.exec(html)?.[1];
    const describedBy = /aria-describedby="([^"]+)"/.exec(html)?.[1];
    expect(labelledBy).toBeTruthy();
    expect(describedBy).toBeTruthy();
    expect(html).toContain(`id="${labelledBy}"`);
    expect(html).toContain(`id="${describedBy}"`);
  });

  it('renders role=group for the inline preview path', async () => {
    const html = await renderSSR({isInline: true});
    expect(html).toContain('role="group"');
    expect(html).not.toContain('role="alertdialog"');
    expect(html).not.toMatch(/<dialog\s+data-variant/);
  });

  it('honours cancelLabel / actionVariant / width', async () => {
    const html = await renderSSR({
      cancelLabel: 'Keep',
      actionVariant: 'primary',
      width: 320,
    });
    expect(html).toContain('Keep');
    expect(html).toContain('data-variant="primary"');
    expect(html).toContain('--astryx-dialog-width:320px');
  });

  it('forwards data-testid to the dialog root', async () => {
    const html = await renderSSR({'data-testid': 'alert'});
    expect(html).toContain('data-testid="alert"');
  });
});

describe('AlertDialog (client)', () => {
  it('forwards the native modal through elementRef', async () => {
    const elementRef = vi.fn<(element: HTMLDialogElement | null) => void>();
    const wrapper = mount(AlertDialog, {attachTo: document.body, props: {...BASE, elementRef}});
    try {
      await flush();
      expect(dialogEl()).toBeInstanceOf(HTMLDialogElement);
      expect(elementRef).toHaveBeenLastCalledWith(dialogEl());
    } finally {
      wrapper.unmount();
    }
    expect(elementRef).toHaveBeenLastCalledWith(null);
  });

  it('focuses the cancel action on open (least destructive)', async () => {
    const wrapper = mount(AlertDialog, {
      attachTo: document.body,
      props: {...BASE},
    });
    await flush();
    const cancel = document.body.querySelector<HTMLButtonElement>('button[data-autofocus]');
    expect(cancel).not.toBeNull();
    expect(cancel?.textContent).toContain('Cancel');
    expect(document.activeElement).toBe(cancel);
    wrapper.unmount();
  });

  it('reports openChange(false) when cancel is clicked', async () => {
    const events: boolean[] = [];
    const wrapper = mount(AlertDialog, {
      attachTo: document.body,
      props: {...BASE, onOpenChange: (next: boolean) => events.push(next)},
    });
    await flush();
    const cancel = document.body.querySelector<HTMLButtonElement>(
      'button[data-autofocus]',
    )!;
    cancel.click();
    await flush();
    expect(events).toEqual([false]);
    wrapper.unmount();
  });

  it('calls onAction without closing the dialog', async () => {
    let actions = 0;
    const wrapper = mount(AlertDialog, {
      attachTo: document.body,
      props: {
        ...BASE,
        onAction: () => {
          actions += 1;
        },
      },
    });
    await flush();
    const buttons = [...document.body.querySelectorAll<HTMLButtonElement>('button')];
    const action = buttons.find(button => button.getAttribute('data-variant') === 'destructive')!;
    action.click();
    await flush();
    expect(actions).toBe(1);
    expect(dialogEl()?.hasAttribute('open')).toBe(true);
    wrapper.unmount();
  });

  it('reports openChange(false) on Escape', async () => {
    const events: boolean[] = [];
    const wrapper = mount(AlertDialog, {
      attachTo: document.body,
      props: {...BASE, onOpenChange: (next: boolean) => events.push(next)},
    });
    await flush();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await flush();
    expect(events).toEqual([false]);
    wrapper.unmount();
  });

  it('does not dismiss on a backdrop press (purpose=form)', async () => {
    const events: boolean[] = [];
    const wrapper = mount(AlertDialog, {
      attachTo: document.body,
      props: {...BASE, onOpenChange: (next: boolean) => events.push(next)},
    });
    await flush();
    const el = dialogEl()!;
    el.dispatchEvent(new Event('pointerdown', {bubbles: true}));
    el.dispatchEvent(new Event('pointerup', {bubbles: true}));
    el.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    await flush();
    expect(events).toEqual([]);
    wrapper.unmount();
  });

  it('shows a loading action without disabling the cancel action', async () => {
    const wrapper = mount(AlertDialog, {
      attachTo: document.body,
      props: {...BASE, isActionLoading: true},
    });
    await flush();
    const busy = document.body.querySelector('button[aria-busy="true"]');
    expect(busy).not.toBeNull();
    const cancel = document.body.querySelector('button[data-autofocus]')!;
    expect(cancel.getAttribute('aria-disabled')).toBeNull();
    wrapper.unmount();
  });
});
