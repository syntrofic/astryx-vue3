// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount} from '@vue/test-utils';
import {renderToString} from '@vue/server-renderer';
import {h, nextTick, ref, type Component} from 'vue';
import {describe, expect, it, vi} from 'vitest';
import {TransferList, TransferListSelector} from './index';
import {transferListBusy} from './transferListBusy';

const options = [
  {value: 'a', label: 'Apple', group: 'Fruit'},
  {value: 'b', label: 'Bean'},
  {value: 'c', label: 'Cherry', group: 'Fruit', isTransferDisabled: true},
];
const props = {label: 'Choices', options, value: [] as string[]};

describe('TransferList', () => {
  it('keeps internal and external names and shows ungrouped rows first', async () => {
    const html = await renderToString(h(TransferList as Component, {...props, 'aria-labelledby': 'external'}));
    expect(html).toMatch(/aria-labelledby="[^"]+ external"/);
    expect(html.indexOf('Bean')).toBeLessThan(html.indexOf('Apple'));
    expect(html).toContain('data-astryx-transfer-action="available"');
    expect(html).toContain('astryx-transfer-list-panel');
  });

  it('renders rich empty-search content in both panels', async () => {
    const wrapper = mount(TransferList as Component, {props: {...props, hasSearch: true, emptySearchText: h('strong', 'Try again')}});
    await wrapper.get('input').setValue('missing');
    expect(wrapper.findAll('strong').map(node => node.text())).toEqual(['Try again', 'Try again']);
    wrapper.unmount();
  });

  it('waits for a committed transfer before moving focus and skips disabled actions', async () => {
    const onChange = vi.fn();
    const wrapper = mount(TransferList as Component, {props: {...props, onChange}, attachTo: document.body});
    const action = wrapper.get('[aria-label="Add Bean"]');
    await action.trigger('click');
    expect(onChange).toHaveBeenCalledWith(['b']);
    expect(document.activeElement).toBe(action.element);
    await wrapper.setProps({value: ['b']});
    await nextTick();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Add Apple');
    wrapper.unmount();
  });

  it('marks available actions busy and prevents edits while the selector saves', async () => {
    const onChange = vi.fn();
    const wrapper = mount(TransferList as Component, {props: {...props, onChange, hasSelectAll: true},
      global: {provide: {[transferListBusy as symbol]: ref(true)}}});
    const enabled = wrapper.get('[aria-label="Add Bean"]');
    expect(enabled.attributes('aria-busy')).toBe('true');
    expect(wrapper.get('[aria-label="Add Cherry"]').attributes('aria-busy')).toBeUndefined();
    await enabled.trigger('click');
    expect(onChange).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('exposes the selector trigger through the Vue template ref', () => {
    const shell = mount(TransferListSelector as Component, {props});
    expect((shell.vm as unknown as {el: HTMLElement}).el).toBe(shell.get('.astryx-complex-selector__trigger').element);
    shell.unmount();
  });

  it('leaves the viewport caps to CSS when the selector requests a custom width', async () => {
    const shell = mount(TransferListSelector as Component, {props: {...props, width: 960}, attachTo: document.body});
    try {
      await shell.get('button[role="combobox"]').trigger('click');
      await nextTick();
      const panel = document.querySelector<HTMLElement>('.astryx-complex-selector__content:has(> .astryx-transfer-list-selector__surface)');
      expect(panel?.style.getPropertyValue('--astryx-transfer-list-width')).toBe('960px');
      expect(panel?.style.maxInlineSize).toBe('');
      expect(panel?.style.maxBlockSize).toBe('');
    } finally {
      shell.unmount();
    }
  });

  it('forwards field container styling and test IDs to the selector', async () => {
    const html = await renderToString(h(TransferListSelector as Component, {
      ...props, containerClassName: 'test-shell', 'data-testid': 'columns',
    }));
    expect(html).toContain('test-shell');
    expect(html).toContain('data-testid="columns"');
  });
});
