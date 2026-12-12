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

it('supplies forced-color bars when a tint is the only change indicator', async () => {
  const {createDiffFile} = await import('./createDiffFile');
  const changed = createDiffFile({oldValue: 'before\n', newValue: 'after\n', path: 'sample.txt'});
  const onLineNumberClick = vi.fn();
  const wrapper = mount(DiffViewer, {props: {file: changed, changeIndicator: 'none', onLineNumberClick}});
  try {
    expect(wrapper.findAll('[data-diff-bar].diff-viewer__forced-bar')).toHaveLength(2);
    expect(wrapper.get('.diff-viewer__chevron-icon').classes()).toContain('diff-viewer__chevron--expanded');
    await wrapper.get('button[data-diff-line-button]').trigger('click');
    expect(onLineNumberClick).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({side: 'old', lineNumber: 1}), expect.any(MouseEvent),
    );
    await wrapper.setProps({hasChangeBackground: false});
    expect(wrapper.findAll('[data-diff-bar]')).toHaveLength(0);
    await wrapper.setProps({changeIndicator: 'bars'});
    expect(wrapper.findAll('[data-diff-bar]')).toHaveLength(2);
    expect(wrapper.find('.diff-viewer__forced-bar').exists()).toBe(false);
  } finally { wrapper.unmount(); }
});
