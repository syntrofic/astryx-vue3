// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type VNode} from 'vue';
import {Icon} from '@syntrofic/core/Icon';
import {Link, LinkProvider} from '@syntrofic/core/Link';
import type {Fixture} from './storyCatalog';
import {link, linkStory as story} from './linkStoryHelpers';

const destination = '#link-destination';
const binding = {href: destination, 'data-a11y-link': true};

interface NavigationWindow extends Window {
  __a11yLinkNavigations?: number;
}

const RouterLink = defineComponent({
  inheritAttrs: false,
  props: {
    onClick: {type: Function},
    onNavigate: {type: Function},
  },
  setup(props, {attrs, slots}) {
    function navigate(event: MouseEvent) {
      props.onClick?.(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      const anchor = event.currentTarget as HTMLAnchorElement;
      const owner = anchor.ownerDocument.defaultView as NavigationWindow | null;
      if (owner) owner.__a11yLinkNavigations = (owner.__a11yLinkNavigations ?? 0) + 1;
      props.onNavigate?.(anchor.getAttribute('href'));
    }

    return () => h('a', {
      ...attrs,
      'data-a11y-link-router': true,
      onClick: navigate,
      onAuxclick: (event: MouseEvent) => event.preventDefault(),
    }, slots.default?.());
  },
});

function frame(control: VNode) {
  return h('div', [control, h('button', {type: 'button'}, 'After')]);
}

const fixtures: readonly Fixture[] = [
  story('TextNative', () => frame(link('Documentation', binding)), 'Link — text-native'),
  story('IconLabelled', () => frame(link(h(Icon, {icon: 'close'}), {
    ...binding, label: 'Close dialog',
  })), 'Link — icon-labelled'),
  story('CurrentPage', () => frame(link('Overview', {...binding, 'aria-current': 'page'})), 'Link — current-page'),
  story('ExternalNewTab', () => frame(link('GitHub', {...binding, isExternalLink: true})), 'Link — external-new-tab'),
  story('ProviderRouter', record => h(LinkProvider, {component: RouterLink}, {default: () =>
    frame(h(Link, {
      'data-a11y-link': true,
      href: '/projects',
      onNavigate: (href: string) => record('Router navigation', href),
    }, {default: () => 'Projects'})),
  }), 'Link — provider-router'),
  story('AsRouter', record => frame(h(Link, {
    'data-a11y-link': true,
    href: '/settings',
    as: RouterLink,
    onNavigate: (href: string) => record('Router navigation', href),
  }, {default: () => 'Settings'})), 'Link — as-router'),
];

export default fixtures;
