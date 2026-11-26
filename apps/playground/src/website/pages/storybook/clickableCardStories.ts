// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {ClickableCard, type ClickableCardProps} from '@syntrofic/core/ClickableCard';
import type {Fixture} from './storyCatalog';
import {bold, details, horizontal, story, variants, type RecordAction} from './cardStoryHelpers';

function card(props: ClickableCardProps & Record<string, unknown>, content: () => VNode) {
  return h(ClickableCard, {width: 300, ...props}, {default: content});
}

function navigation(record: RecordAction, label: string, href: string, content: () => VNode) {
  return h('div', {
    onMouseupCapture(event: MouseEvent) {
      if (event.button !== 1 || (event.target as Element | null)?.closest?.('button')) return;
      event.preventDefault();
      event.stopPropagation();
      record(href);
    },
  }, [card({
    label, href,
    onClick(event: MouseEvent) { event.preventDefault(); record(href); },
  }, content)]);
}

const fixtures: readonly Fixture[] = [
  story('Navigation', record => () => navigation(record, 'Settings', '/settings',
    () => details('Settings', 'Manage your preferences'),
  ), {title: 'Navigation (href)'}),
  story('WithOnClick', record => () => card({label: 'Open modal', onClick: () => record('Card clicked!')},
    () => details('Click me', 'Opens a modal'),
  ), {title: 'Action (onClick)'}),
  story('NestedButton', record => () => navigation(record, 'Product card', '/product/123',
    () => details('Product Name', '$29.99', h(Button, {
      label: 'Add to cart', variant: 'primary', onClick: () => record('Added to cart! (card did NOT navigate)'),
    })),
  ), {title: 'Nested Interactive Elements'}),
  story('Disabled', () => () => card({
    label: 'Disabled card', href: '/settings', target: '_blank', isDisabled: true,
    // Here the entire group is inactive and the slot has no separate control.
    role: 'group', 'aria-disabled': true,
  },
    () => details('Disabled', 'This card cannot be clicked'),
  )),
  story('ColorVariants', record => () => horizontal(() => [
    ...variants.slice(0, 2), 'transparent' as const, ...variants.slice(2),
  ].map(variant => card({key: variant, label: variant, variant, width: 140, onClick: () => record(variant)},
    () => bold(variant),
  )), true), {title: 'Color Variants'}),
];

export default fixtures;
