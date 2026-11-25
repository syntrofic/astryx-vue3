// Copyright (c) Meta Platforms, Inc. and affiliates.
// ComplexSelector 测试：SSR 结构 / 变体反射 / 打开关闭 / 内容渲染函数 / handle。

import {describe, expect, it, vi} from 'vitest';
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type Component,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ComplexSelector from './ComplexSelector.vue';

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(ComplexSelector as Component, {...props, ...pickerFor(props, slots)}),
  });
  return renderToString(app);
}

function pickerFor(
  props: Record<string, unknown>,
  slots: Record<string, unknown>,
): Record<string, unknown> {
  if (props.children) return {};
  if (slots.default) return {};
  return {children: () => 'picker'};
}

function mountSelector(
  props: Record<string, unknown> = {},
  slots: Record<string, unknown> = {},
) {
  const hasSlots = Object.keys(slots).length > 0;
  const all: Record<string, unknown> = {
    label: 'Size',
    value: 'md',
    ...(hasSlots ? {} : {children: () => 'picker'}),
    ...props,
  };
  return mount(ComplexSelector as Component, {
    props: all,
    slots: hasSlots ? slots : {'trigger-label': () => h('i', null, 'Slot label')},
    attachTo: document.body,
  });
}

function dialog(): HTMLElement | null {
  return document.querySelector('.astryx-complex-selector__content');
}

describe('ComplexSelector', () => {
  it('SSR renders the field + control with reflected data attributes', async () => {
    const html = await render({label: 'Size', value: 'md'});
    expect(html).toContain('class="astryx-field"');
    expect(html).toContain('astryx-complex-selector');
    expect(html).toContain('data-variant="input"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('astryx-complex-selector-indicator-icon');
    expect(html).toContain('Select…');
    expect(html).toContain('<template></template>');
    expect(html).not.toContain('astryx-complex-selector__content');
  });

  it('reflects every variant and size', async () => {
    for (const size of ['sm', 'md', 'lg']) {
      const html = await render({label: 'x', value: 'a', size});
      expect(html, size).toContain(`data-size="${size}"`);
    }
    for (const variant of ['input', 'secondary', 'ghost'] as const) {
      const html = await render({label: 'x', value: 'a', variant});
      expect(html, variant).toContain(`data-variant="${variant}"`);
    }
  });

  it('renders triggerLabel instead of the placeholder', async () => {
    const html = await render({label: 'Size', value: 'md', triggerLabel: 'Medium'});
    expect(html).toContain('Medium');
    expect(html).not.toContain('Select…');
  });

  it('renders status message with detached variant on secondary', async () => {
    const html = await render({
      label: 'Size',
      value: 'md',
      variant: 'secondary',
      status: {type: 'error', message: 'Bad size'},
    });
    expect(html).toContain('data-status="error"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('Bad size');
    expect(html).toContain('data-variant="detached"');
  });

  it('disabled keeps the tab stop and aria-disabled', async () => {
    const html = await render({label: 'Size', value: 'md', isDisabled: true});
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('type="button"');
  });

  it('loading shows a spinner and aria-busy', async () => {
    const html = await render({label: 'Size', value: 'md', isLoading: true});
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('astryx-spinner');
  });

  it('opens the dialog surface on click and renders the content function', async () => {
    const wrapper = mountSelector(
      {},
      {default: () => h('div', {'data-picker': ''}, 'picker content')},
    );
    await wrapper.get('button[role="combobox"]').trigger('click');
    await nextTick();
    await nextTick();
    expect(dialog()).not.toBeNull();
    expect(dialog()?.textContent).toContain('picker content');
    // dialog role 在层容器上
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    wrapper.unmount();
  });

  it('commits a value through the content callback', async () => {
    const wrapper = mountSelector(
      {},
      {
        default: (args: {
          onChange: (value: unknown) => void;
        }) => h('button', {id: 'commit', onClick: () => args.onChange('lg')}, 'pick'),
      },
    );
    await wrapper.get('button[role="combobox"]').trigger('click');
    await nextTick();
    await nextTick();
    document.getElementById('commit')?.dispatchEvent(
      new MouseEvent('click', {bubbles: true}),
    );
    await nextTick();
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['lg']);
    expect(wrapper.emitted('change')?.[0]).toEqual(['lg']);
    wrapper.unmount();
  });

  it('close() from the content hides the surface', async () => {
    const wrapper = mountSelector(
      {},
      {
        default: (args: {close: () => void}) =>
          h('button', {id: 'close', onClick: args.close}, 'close'),
      },
    );
    await wrapper.get('button[role="combobox"]').trigger('click');
    await nextTick();
    await nextTick();
    expect(dialog()).not.toBeNull();
    document.getElementById('close')?.dispatchEvent(
      new MouseEvent('click', {bubbles: true}),
    );
    await nextTick();
    expect(dialog()).toBeNull();
    wrapper.unmount();
  });

  it('Escape closes the surface', async () => {
    const wrapper = mountSelector({}, {default: () => h('div', 'content')});
    await wrapper.get('button[role="combobox"]').trigger('click');
    await nextTick();
    await nextTick();
    expect(dialog()).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    await nextTick();
    expect(dialog()).toBeNull();
    wrapper.unmount();
  });

  it('ArrowDown opens the surface', async () => {
    const wrapper = mountSelector({}, {default: () => h('div', 'content')});
    await wrapper.get('button[role="combobox"]').trigger('keydown', {key: 'ArrowDown'});
    await nextTick();
    await nextTick();
    expect(dialog()).not.toBeNull();
    wrapper.unmount();
  });

  it('disabled never opens', async () => {
    const wrapper = mountSelector(
      {isDisabled: true},
      {default: () => h('div', 'content')},
    );
    await wrapper.get('button[role="combobox"]').trigger('click');
    await nextTick();
    expect(dialog()).toBeNull();
    wrapper.unmount();
  });

  it('exposes the imperative handle', async () => {
    const wrapper = mountSelector({}, {default: () => h('div', 'content')});
    const handle = wrapper.vm as unknown as {
      open: () => void;
      close: () => void;
      toggle: () => void;
      isOpen: () => boolean;
    };
    expect(handle.isOpen()).toBe(false);
    handle.open();
    await nextTick();
    await nextTick();
    expect(handle.isOpen()).toBe(true);
    expect(dialog()).not.toBeNull();
    handle.close();
    await nextTick();
    expect(handle.isOpen()).toBe(false);
    wrapper.unmount();
  });

  it('renderTrigger mode renders the caller control as the anchor', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(ComplexSelector as Component, {
              label: 'Assignee',
              value: 'a',
              renderTrigger: (triggerProps: Record<string, unknown>) =>
                h(
                  'button',
                  {
                    ...triggerProps,
                    class: 'my-trigger',
                    onClick: () => {
                      (triggerProps.onClick as () => void)();
                    },
                  },
                  'Assign',
                ),
              children: () => 'picker content',
            });
        },
      }),
      {attachTo: document.body},
    );
    const control = wrapper.get('button.my-trigger');
    expect(control.attributes('role')).toBe('combobox');
    expect(control.attributes('aria-haspopup')).toBe('dialog');
    await control.trigger('click');
    await nextTick();
    await nextTick();
    expect(document.querySelector('.astryx-complex-selector__content')).not.toBeNull();
    wrapper.unmount();
  });

  it('onOpenChange fires on open and close', async () => {
    const onOpenChange = vi.fn();
    const wrapper = mountSelector(
      {onOpenChange},
      {default: () => h('div', 'content')},
    );
    await wrapper.get('button[role="combobox"]').trigger('click');
    await nextTick();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    await wrapper.get('button[role="combobox"]').trigger('click');
    await nextTick();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    wrapper.unmount();
  });

  it('changeAction is called with the committed value', async () => {
    const changeAction = vi.fn();
    const wrapper = mountSelector(
      {changeAction},
      {
        default: (args: {onChange: (value: unknown) => void}) =>
          h('button', {id: 'commit2', onClick: () => args.onChange('sm')}, 'pick'),
      },
    );
    await wrapper.get('button[role="combobox"]').trigger('click');
    await nextTick();
    await nextTick();
    document.getElementById('commit2')?.dispatchEvent(
      new MouseEvent('click', {bubbles: true}),
    );
    await nextTick();
    expect(changeAction).toHaveBeenCalledWith('sm');
    wrapper.unmount();
  });
});

void ref;
