// Copyright (c) Meta Platforms, Inc. and affiliates.
// Button 组件测试：SSR 结构 / 变体反射 / 禁用与 loading / 链接多态 / 事件与 ref。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, defineComponent, h, nextTick, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {flushPromises, mount} from '@vue/test-utils';
import Button from './Button.vue';
import Tooltip from '../Tooltip/Tooltip.vue';

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(Button as Component, props, slots),
  });
  return renderToString(app);
}

function mountButton(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
) {
  return mount(Button as Component, {props, slots});
}

describe('Button', () => {
  it('SSR renders button with stable class and reflected data attributes', async () => {
    const html = await render({label: 'Click me'});
    expect(html).toContain('class="astryx-button');
    expect(html).toContain('data-variant="secondary"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('data-elevation="none"');
    expect(html).toContain('type="button"');
    expect(html).toContain('data-astryx-pressable');
    // 非 ghost 不输出 edge-comp 标记
    expect(html).not.toContain('data-astryx-edge-comp');
    expect(html).toContain('Click me');
  });

  it('reflects every variant and size', async () => {
    for (const variant of ['primary', 'secondary', 'ghost', 'destructive']) {
      const html = await render({label: 'x', variant});
      expect(html, variant).toContain(`data-variant="${variant}"`);
    }
    for (const size of ['sm', 'md', 'lg']) {
      const html = await render({label: 'x', size});
      expect(html, size).toContain(`data-size="${size}"`);
    }
    for (const elevation of ['none', 'low', 'med', 'high']) {
      const html = await render({label: 'x', elevation});
      expect(html, elevation).toContain(`data-elevation="${elevation}"`);
    }
  });

  it('ghost variant carries the edge-compensation marker', async () => {
    const html = await render({label: 'x', variant: 'ghost'});
    expect(html).toContain('data-astryx-edge-comp');
  });

  it('isIconOnly renders aria-label and no label text node', async () => {
    const html = await render({label: 'Settings', isIconOnly: true});
    expect(html).toContain('aria-label="Settings"');
    expect(html).not.toContain('>Settings</span>');
    expect(html).toContain('astryx-button--icon-only');
  });

  it('renders icon and endContent props / slots', async () => {
    const withProps = await render({label: 'Edit', icon: 'E', endContent: '3'});
    expect(withProps).toContain('astryx-button__icon');
    expect(withProps).toContain('astryx-button__end-content');
    const withSlots = await render(
      {label: 'Edit'},
      {
        icon: () => h('b', null, 'I'),
        'end-content': () => h('i', null, 'N'),
      },
    );
    expect(withSlots).toContain('<b>I</b>');
    expect(withSlots).toContain('<i>N</i>');
  });

  it('renders default slot instead of label and derives aria-label', async () => {
    const html = await render({label: 'Accessible'}, {default: () => 'Visible'});
    expect(html).toContain('aria-label="Accessible"');
    expect(html).toContain('Visible');
  });

  it('does not add aria-label when slot text equals label', async () => {
    const html = await render({label: 'Same'}, {default: () => 'Same'});
    expect(html).not.toContain('aria-label');
  });

  it('loading renders spinner + live region and aria-busy', async () => {
    const html = await render({label: 'Saving', isLoading: true});
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-disabled="true"');
    // busy-only 不降透明度（不出现 true-disabled 修饰类）
    expect(html).not.toContain('astryx-button--true-disabled');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('astryx-spinner');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-shade="inherit"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    // 初始 loading：播报区 SSR 时为空（挂载后下一帧才写入）
    expect(html).not.toContain('>Loading</span>');
    // loading 非 icon-only 时用 aria-label 播报按钮用途
    expect(html).toContain('aria-label="Saving"');
  });

  it('disabled renders aria-disabled but never the native disabled attribute', async () => {
    const html = await render({label: 'Nope', isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toMatch(/<button[^>]*\sdisabled/);
    expect(html).toContain('astryx-button--true-disabled');
  });

  it('disabled submit button falls back to type=button during hydration', async () => {
    const html = await render({label: 'Send', type: 'submit', isDisabled: true});
    expect(html).toContain('type="button"');
  });

  it('renders an anchor when href is provided', async () => {
    const html = await render({
      label: 'Visit',
      href: 'https://example.com',
      target: '_blank',
      rel: 'noopener',
    });
    expect(html).toMatch(/<a[^>]*href="https:\/\/example\.com"/);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener"');
    expect(html).not.toContain('type="button"');
  });

  it('disabled + href falls back to a button', async () => {
    const html = await render({
      label: 'Visit',
      href: 'https://example.com',
      isDisabled: true,
    });
    expect(html).toMatch(/<button/);
    expect(html).not.toMatch(/<a /);
  });

  it('width is passed as an inline CSS variable (StyleX dynamic class pattern)', async () => {
    const html = await render({label: 'x', width: 240});
    expect(html).toContain('--astryx-button-width:240px');
    expect(html).toContain('astryx-button--sized');
    const htmlPercent = await render({label: 'x', width: '100%'});
    expect(htmlPercent).toContain('--astryx-button-width:100%');
  });

  it('click calls the onClick prop', async () => {
    const onClick = vi.fn();
    const wrapper = mountButton({label: 'x', onClick});
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not call onClick when disabled, and cancels the event', async () => {
    const onClick = vi.fn();
    const wrapper = mountButton({label: 'x', isDisabled: true, onClick});
    await wrapper.trigger('click');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('clickAction shows busy state while pending and dedupes re-clicks', async () => {
    let resolveAction: () => void = () => {};
    const clickAction = vi.fn(
      () =>
        new Promise<void>(resolve => {
          resolveAction = resolve;
        }),
    );
    const wrapper = mountButton({label: 'x', clickAction});
    await wrapper.trigger('click');
    await nextTick();
    expect(wrapper.attributes('aria-busy')).toBe('true');
    // 动作未结算：第二次点击被 ref guard 去重
    await wrapper.trigger('click');
    expect(clickAction).toHaveBeenCalledTimes(1);
    resolveAction();
    await flushPromises();
    await nextTick();
    expect(wrapper.attributes('aria-busy')).toBeUndefined();
  });

  it('isInterruptible lets a re-click start a fresh action and stays focusable', async () => {
    const resolvers: Array<() => void> = [];
    const clickAction = vi.fn(
      () =>
        new Promise<void>(resolve => {
          resolvers.push(resolve);
        }),
    );
    const wrapper = mountButton({label: 'x', clickAction, isInterruptible: true});
    await wrapper.trigger('click');
    await nextTick();
    expect(wrapper.attributes('aria-busy')).toBe('true');
    expect(wrapper.attributes('aria-disabled')).toBeUndefined();
    await wrapper.trigger('click');
    expect(clickAction).toHaveBeenCalledTimes(2);
    for (const resolve of resolvers) resolve();
    await flushPromises();
    await nextTick();
    expect(wrapper.attributes('aria-busy')).toBeUndefined();
  });

  it('disabled button cancels Enter and Space but passes other keys through', async () => {
    const onKeydown = vi.fn();
    const wrapper = mountButton({label: 'x', isDisabled: true, onKeydown});
    const el = wrapper.element as HTMLButtonElement;
    const enter = new KeyboardEvent('keydown', {key: 'Enter', cancelable: true, bubbles: true});
    el.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    const escape = new KeyboardEvent('keydown', {key: 'Escape', cancelable: true, bubbles: true});
    el.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(false);
    expect(onKeydown).toHaveBeenCalled();
  });

  it('enabled button leaves Enter activation to the browser', async () => {
    const wrapper = mountButton({label: 'x'});
    const el = wrapper.element as HTMLButtonElement;
    const enter = new KeyboardEvent('keydown', {key: 'Enter', cancelable: true, bubbles: true});
    el.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
  });

  it('exposes el + focus/blur matching the official ref surface', async () => {
    const wrapper = mount(Button as Component, {
      props: {label: 'x'},
      attachTo: document.body,
    });
    const vm = wrapper.vm as unknown as {el: HTMLElement | null; focus: () => void; blur: () => void};
    expect(vm.el).toBe(wrapper.element);
    vm.focus();
    expect(document.activeElement).toBe(wrapper.element);
    vm.blur();
    expect(document.activeElement).not.toBe(wrapper.element);
    wrapper.unmount();
  });

  // ---------------------------------------------------------------------------
  // tooltip：官方 useTooltip 的 context 层（SSR = 隐藏描述 + 惰性哨兵）
  // ---------------------------------------------------------------------------
  it('renders no tooltip wiring without the tooltip prop (single root stays)', async () => {
    const html = await render({label: 'Save'});
    expect(html).not.toContain('aria-describedby');
    expect(html).not.toContain('<template');
    // 没有 tooltip 时保持单根契约（包装组件依赖）
    expect((mountButton({label: 'Save'}).element as Element).tagName).toBe('BUTTON');
  });

  it('links an SSR description before the inert layer marker', async () => {
    const html = await render({label: 'Save', tooltip: 'Save your work'});
    const root = document.createElement('div');
    root.innerHTML = html;
    const description = root.querySelector<HTMLElement>('[data-astryx-tooltip-description]')!;
    expect(description.hidden).toBe(true);
    expect(description.textContent).toBe('Save your work');
    expect(description.id).toBe(root.querySelector('button')?.getAttribute('aria-describedby'));
    expect(html).toMatch(/aria-describedby="_R_[0-9A-Za-z]+_-description"/);
    expect(html).toContain('<template></template>');
    // 哨兵是按钮的兄弟节点、且在按钮之后（官方 Fragment：element + tooltip layer）。
    // SSR 会夹带片段/注释锚点（L2 归一化忽略），只校验相对顺序。
    expect(html.indexOf('<template></template>')).toBeGreaterThan(
      html.indexOf('</button>'),
    );
  });

  it('tooltip equal to the accessible name omits aria-describedby but keeps the sentinel', async () => {
    const html = await render({label: 'Save', tooltip: 'Save'});
    expect(html).not.toContain('aria-describedby');
    expect(html).toContain('<template></template>');
  });

  it('icon-only tooltip compares against the derived aria-label name', async () => {
    const differs = await render({label: 'Settings', isIconOnly: true, tooltip: 'Open settings'});
    expect(differs).toContain('aria-describedby');
    const same = await render({label: 'Settings', isIconOnly: true, tooltip: 'Settings'});
    expect(same).not.toContain('aria-describedby');
    expect(same).toContain('<template></template>');
  });

  it('keeps repeated tooltip text out of the mounted accessible description', async () => {
    const wrapper = mount(Button as Component, {
      props: {label: 'Close', isIconOnly: true, tooltip: 'Close'},
      attachTo: document.body,
    });
    try {
      await nextTick();
      const button = wrapper.get('button');
      expect(button.attributes('aria-label')).toBe('Close');
      expect(button.attributes('aria-describedby')).toBeUndefined();
      expect(wrapper.find('[data-astryx-tooltip-description]').exists()).toBe(false);
      expect(wrapper.find('[role="tooltip"]').exists()).toBe(false);

      await wrapper.setProps({'aria-describedby': 'caller-hint', tooltip: 'Close this dialog'});
      await nextTick();
      const description = wrapper.get('[data-astryx-tooltip-description]');
      expect(description.text()).toBe('Close this dialog');
      expect(button.attributes('aria-describedby')).toBe(`caller-hint ${description.attributes('id')}`);
      await wrapper.setProps({tooltip: ' Close '});
      await nextTick();
      expect(button.attributes('aria-describedby')).toBe('caller-hint');
      expect(wrapper.find('[data-astryx-tooltip-description]').exists()).toBe(false);
    } finally {
      wrapper.unmount();
    }
  });

  it('composes the caller aria-describedby before the tooltip layer id', async () => {
    const html = await render({
      label: 'Save',
      tooltip: 'Save your work',
      'aria-describedby': 'caller-hint',
    });
    expect(html).toMatch(/aria-describedby="caller-hint _R_[0-9A-Za-z]+_-description"/);
  });

  it('empty-string tooltip mirrors the official dangling reference without a sentinel', async () => {
    const html = await render({label: 'Save', tooltip: ''});
    expect(html).toContain('aria-describedby');
    expect(html).not.toContain('<template');
  });

  it('mounts the real tooltip surface on hover and keeps the sentinel', async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mount(Button as Component, {
        props: {label: 'Save', tooltip: 'Save your work'},
        attachTo: document.body,
      });
      // anchor ref 挂载后同步给 useTooltip
      await nextTick();
      const button = wrapper.find('button');
      const describedBy = button.attributes('aria-describedby');
      expect(describedBy).toBeTruthy();
      const resting = document.getElementById(describedBy!);
      expect(resting?.hidden).toBe(true);
      expect(resting?.textContent).toBe('Save your work');
      expect(wrapper.find('[role="tooltip"]').exists()).toBe(false);

      await button.trigger('mouseenter');
      vi.advanceTimersByTime(250);
      await nextTick();
      await nextTick();

      const surface = document.getElementById(describedBy!);
      expect(surface).not.toBeNull();
      expect(surface!.closest('[role="tooltip"]')).not.toBeNull();
      expect(resting?.isConnected).toBe(false);
      expect(document.querySelectorAll('[id="' + describedBy + '"]')).toHaveLength(1);
      expect(surface!.textContent).toContain('Save your work');
      // 哨兵始终保留在按钮之后（官方 ContextLayerSlot 语义）
      expect(wrapper.html()).toContain('<template></template>');
      wrapper.unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows a clipped label on keyboard focus without adding a duplicate accessible description', async () => {
    const wrapper = mount(Button as Component, {
      props: {label: 'A clipped label'},
      attachTo: document.body,
    });
    try {
      Object.defineProperties(wrapper.get('.astryx-button__label').element, {
        clientWidth: {value: 20}, scrollWidth: {value: 180},
      });
      const button = wrapper.get('button').element;
      document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Tab', bubbles: true}));
      button.focus();
      await nextTick();
      await nextTick();
      const layer = document.querySelector('[role="tooltip"]');
      expect(layer?.textContent).toBe('A clipped label');
      expect(layer?.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
      expect(button.getAttribute('aria-describedby')).toBeNull();
    } finally {
      wrapper.unmount();
    }
  });

  it('yields to a wrapping tooltip both before and after its first display', async () => {
    const wrapper = mount(Tooltip as Component, {
      props: {content: 'Save the draft'},
      slots: {default: () => h(Button as Component, {label: 'Save'})},
      attachTo: document.body,
    });
    try {
      Object.defineProperties(wrapper.get('.astryx-button__label').element, {
        clientWidth: {value: 20}, scrollWidth: {value: 180},
      });
      const button = wrapper.get('button').element;
      const id = button.getAttribute('aria-describedby')!;
      expect(document.getElementById(id)?.hidden).toBe(true);
      for (let focus = 0; focus < 2; focus++) {
        document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Tab', bubbles: true}));
        button.focus();
        await nextTick();
        await nextTick();
        const layers = document.querySelectorAll('[role="tooltip"]');
        expect(layers).toHaveLength(1);
        expect(layers[0]?.textContent).toBe('Save the draft');
        expect(layers[0]?.firstElementChild).toBe(document.getElementById(id));
        button.blur();
        await nextTick();
      }
    } finally {
      wrapper.unmount();
    }
  });

  it('keeps the button element when the tooltip prop toggles at runtime', async () => {
    // 官方永远返回 Fragment：tooltip 增删只增删兄弟哨兵，按钮 DOM 不重建（焦点不丢）。
    const wrapper = mount(Button as Component, {
      props: {label: 'Save', tooltip: 'Save your work'},
      attachTo: document.body,
    });
    const before = wrapper.find('button').element;
    await wrapper.setProps({tooltip: undefined});
    await nextTick();
    expect(wrapper.find('button').element).toBe(before);
    expect(wrapper.html()).not.toContain('<template');
    await wrapper.setProps({tooltip: 'Save your work'});
    await nextTick();
    expect(wrapper.find('button').element).toBe(before);
    expect(wrapper.html()).toContain('<template></template>');
    wrapper.unmount();
  });
});
