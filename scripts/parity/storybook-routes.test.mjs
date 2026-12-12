// Copyright (c) Meta Platforms, Inc. and affiliates.

import {afterEach, describe, expect, it} from 'vitest';
import {currentPath, resolveRoute} from '../../apps/playground/src/website/router.ts';

const initialUrl = window.location.href;

function open(url) {
  window.history.replaceState(null, '', url);
  window.dispatchEvent(new window.HashChangeEvent('hashchange'));
  return resolveRoute(currentPath.value);
}

afterEach(() => open(initialUrl));

describe('Storybook audit routes', () => {
  it.each(['/iframe.html', '/storybook/iframe.html'])('resolves %s for RTL and axe', path => {
    const query = new URLSearchParams({
      id: 'core-carousel--default', viewMode: 'story', globals: 'direction:rtl', args: 'gap:2',
    });
    const route = open(`${path}?${query}`);
    expect(route).toMatchObject({page: 'storybook', docSlug: '', storyLink: query.toString()});
  });

  it('keeps direction, viewport and encoded args after the canvas redirect', () => {
    const settings = 'dir=rtl&viewportFrame=1&args=label%3ANext%3Bgap%3A2';
    expect(open(`/#/storybook/Carousel/Default/canvas?${settings}#item%202`)).toMatchObject({
      page: 'storybook', docSlug: 'Carousel/Default', storyCanvas: {settings}, section: 'item 2',
    });
  });

  it('preserves manager settings outside standalone canvas mode', () => {
    expect(open('/#/storybook/Button/Primary?mode=dark&dir=rtl')).toMatchObject({
      page: 'storybook', docSlug: 'Button/Primary', storySettings: 'mode=dark&dir=rtl',
    });
  });
});
