// Copyright (c) Meta Platforms, Inc. and affiliates.

import {mount} from '@vue/test-utils';
import {renderToString} from '@vue/server-renderer';
import {createSSRApp, h} from 'vue';
import {describe, expect, it, vi} from 'vitest';
import {NavHeadingMenuItem} from './index';
import {fixtures} from './NavHeadingMenuItem.fixtures';

describe('NavHeadingMenuItem', () => {
  it.each(fixtures)('renders $name with menu semantics', async fixture => {
    const html = await renderToString(createSSRApp({
      render: () => h(NavHeadingMenuItem, fixture.props),
    }));
    const item = new DOMParser().parseFromString(html, 'text/html').querySelector('[role="menuitem"]');
    expect(item?.textContent).toContain(fixture.props.label);
    expect(item?.getAttribute('tabindex')).toBe('-1');
    const disabled = 'isDisabled' in fixture.props;
    expect(item?.getAttribute('aria-disabled')).toBe(disabled ? 'true' : null);
    expect(item?.getAttribute('href')).toBe(!disabled && 'href' in fixture.props ? fixture.props.href : null);
  });

  it('blocks activation for a disabled item', async () => {
    const onClick = vi.fn();
    const wrapper = mount(NavHeadingMenuItem, {
      props: {label: 'Account', href: '/account', isDisabled: true, onClick},
    });
    try {
      await wrapper.trigger('click');
      expect(onClick).not.toHaveBeenCalled();
      expect(wrapper.attributes('href')).toBeUndefined();
    } finally {
      wrapper.unmount();
    }
  });
});
