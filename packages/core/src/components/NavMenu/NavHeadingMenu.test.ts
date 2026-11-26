// Copyright (c) Meta Platforms, Inc. and affiliates.

import {mount} from '@vue/test-utils';
import {renderToString} from '@vue/server-renderer';
import {createSSRApp, h} from 'vue';
import {describe, expect, it, vi} from 'vitest';
import {NavHeadingMenu, NavHeadingMenuItem} from './index';
import {fixtures} from './NavHeadingMenu.fixtures';

describe('NavHeadingMenu', () => {
  it.each(fixtures)('renders $name as an accessible standalone menu', async fixture => {
    const content = 'slots' in fixture ? fixture.slots.default : '';
    const app = createSSRApp({
      render: () => h(NavHeadingMenu, fixture.props, {default: () => content}),
    });
    const html = await renderToString(app);
    const menu = new DOMParser().parseFromString(html, 'text/html').querySelector('[role="menu"]');
    expect(menu?.classList.contains('astryx-nav-heading-menu')).toBe(true);
    expect(menu?.getAttribute('data-size')).toBe('size' in fixture.props ? fixture.props.size : 'md');
    expect(menu?.textContent).toBe(content);
  });

  it('moves focus and activates a focused item from the keyboard', async () => {
    const onClick = vi.fn();
    const wrapper = mount(NavHeadingMenu, {
      attachTo: document.body,
      props: {size: 'lg'},
      slots: {default: () => [
        h(NavHeadingMenuItem, {label: 'Dashboard'}),
        h(NavHeadingMenuItem, {label: 'Settings', onClick}),
      ]},
    });
    try {
      const [first, second] = wrapper.findAll('[role="menuitem"]');
      expect(second?.attributes('data-size')).toBe('lg');
      (first?.element as HTMLElement).focus();
      await first?.trigger('keydown', {key: 'ArrowDown'});
      expect(document.activeElement).toBe(second?.element);
      await second?.trigger('keydown', {key: 'Enter'});
      expect(onClick).toHaveBeenCalledOnce();
    } finally {
      wrapper.unmount();
    }
  });
});
