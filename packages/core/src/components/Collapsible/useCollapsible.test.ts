// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, nextTick, ref} from 'vue';
import {mount} from '@vue/test-utils';
import {describe, expect, it, vi} from 'vitest';
import {useCollapsible, type UseCollapsibleReturn} from './useCollapsible';
import {CollapsibleGroupContext} from './CollapsibleGroupContext';

describe('useCollapsible regions and setters', () => {
  it('links the trigger, exposes current expanded state, and omits disabled bindings', async () => {
    const enabled = ref(true);
    let api!: UseCollapsibleReturn;
    const wrapper = mount({
      setup() {
        api = useCollapsible({isCollapsible: enabled});
        return () => [h('button', {...api.triggerProps}), h('section', {...api.regionProps})];
      },
    });
    const button = wrapper.get('button');
    expect(button.attributes('aria-controls')).toBe(wrapper.get('section').attributes('id'));
    expect(button.attributes('aria-expanded')).toBe('true');
    await button.trigger('click');
    expect(button.attributes('aria-expanded')).toBe('false');
    api.setIsOpen(true);
    await nextTick();
    expect(button.attributes('aria-expanded')).toBe('true');
    enabled.value = false;
    await nextTick();
    expect(api.triggerProps).toEqual({'aria-controls': api.regionProps.id});
    await button.trigger('click');
    expect(api.isOpen.value).toBe(true);
    wrapper.unmount();
  });

  it('keeps controlled state with its owner and only toggles a group for a change', () => {
    const toggle = vi.fn();
    const onOpenChange = vi.fn();
    let controlled!: UseCollapsibleReturn;
    let grouped!: UseCollapsibleReturn;
    const wrapper = mount({
      setup() {
        controlled = useCollapsible({isCollapsible: {isOpen: false, onOpenChange}});
        grouped = useCollapsible({isCollapsible: true, value: 'one'});
        return () => null;
      },
    }, {global: {provide: {[CollapsibleGroupContext as symbol]: {isOpen: () => true, toggle}}}});
    controlled.setIsOpen(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(controlled.isOpen.value).toBe(false);
    grouped.setIsOpen(true);
    expect(toggle).not.toHaveBeenCalled();
    grouped.setIsOpen(false);
    expect(toggle.mock.calls).toEqual([['one']]);
    wrapper.unmount();
  });
});
