// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount} from '@vue/test-utils';
import {describe, expect, it, vi} from 'vitest';
import DiffViewer from './DiffViewer.vue';
import type {DiffViewerFile} from './diffTypes';

const file: DiffViewerFile = {oldPath: 'demo.ts', newPath: 'demo.ts', isBinary: false, status: 'modified', hunks: []};

describe('DiffViewer collapsible', () => {
  it('starts closed on request, toggles and announces the new open state', async () => {
    const onOpenChange = vi.fn();
    const wrapper = mount(DiffViewer, {props: {file, collapsible: {defaultIsOpen: false, onOpenChange}}});
    const toggle = wrapper.get('button[aria-expanded]');
    expect(toggle.attributes('aria-expanded')).toBe('false');
    const bodyId = toggle.attributes('aria-controls');
    expect(wrapper.get('[hidden]').attributes('id')).toBe(bodyId);
    await toggle.trigger('click');
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(toggle.attributes('aria-expanded')).toBe('true');
    expect(wrapper.find('.diff-viewer__message').exists()).toBe(true);
    await toggle.trigger('click');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(wrapper.find('.diff-viewer__message').exists()).toBe(false);
    wrapper.unmount();
  });
  it('leaves visibility to the controller and always shows non-collapsible files', async () => {
    const onOpenChange = vi.fn();
    const wrapper = mount(DiffViewer, {props: {file, collapsible: {isOpen: false, onOpenChange}}});
    const toggle = wrapper.get('button[aria-expanded]');
    await toggle.trigger('click');
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(toggle.attributes('aria-expanded')).toBe('false');
    await wrapper.setProps({collapsible: false});
    expect(wrapper.find('button[aria-expanded]').exists()).toBe(false);
    expect(wrapper.find('.diff-viewer__message').exists()).toBe(true);
    wrapper.unmount();
  });
  it('starts open by default and never hides a file without a path', async () => {
    const wrapper = mount(DiffViewer, {props: {file}});
    expect(wrapper.get('button[aria-expanded]').attributes('aria-expanded')).toBe('true');
    await wrapper.setProps({file: {...file, oldPath: null, newPath: null}, collapsible: {isOpen: false}});
    expect(wrapper.find('button[aria-expanded]').exists()).toBe(false);
    expect(wrapper.find('.diff-viewer__message').exists()).toBe(true);
    wrapper.unmount();
  });
});
