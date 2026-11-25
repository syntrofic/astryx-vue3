// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type Component, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {NavIcon} from '@syntrofic/core/NavIcon';
import {TopNav, TopNavHeading, TopNavItem, type TopNavHeadingProps, type TopNavItemProps} from '@syntrofic/core/TopNav';
import {BellIcon, MagnifyingGlassIcon, UserCircleIcon} from './navigationStoryIcons';
import type {Fixture} from './storyCatalog';

export function sizedIcon(icon: Component, size = 16) {
  return h(icon, {style: {width: `${size}px`, height: `${size}px`}});
}

export function navHeading(heading: string, logo?: Component, props?: Omit<TopNavHeadingProps, 'heading'>) {
  return h(TopNavHeading, {
    heading, ...props,
    logo: logo ? h(NavIcon, null, {default: () => sizedIcon(logo)}) : undefined,
  });
}

export function navItem(label: string, props: Omit<TopNavItemProps, 'label'> & {key?: string} = {}) {
  return h(TopNavItem, {label, href: '#', ...props});
}

export function navItems(labels: readonly string[]) {
  return labels.map((label, index) => navItem(label, {key: label, isSelected: index === 0}));
}

const endIcons = {Search: MagnifyingGlassIcon, Notifications: BellIcon, Profile: UserCircleIcon};
export function utilityButton(label: keyof typeof endIcons) {
  return h(Button, {label, variant: 'ghost', isIconOnly: true, icon: sizedIcon(endIcons[label])});
}

interface NavContents {
  heading: VNodeChild;
  startContent?: VNodeChild;
  centerContent?: VNodeChild;
  endContent?: VNodeChild;
  children?: VNodeChild;
}
export function navBar(label: string, {children, ...content}: NavContents) {
  return h(TopNav, {label, ...content}, children == null ? undefined : {default: () => children});
}

export type LogAction = (label: string, value: unknown) => void;

export function fullNavStory(
  name: string, render: (label: string, log: LogAction) => VNodeChild,
  options: {title?: string; label?: string; collectArgs?: boolean} = {},
): Fixture {
  const label = options.label ?? 'Main navigation';
  return {
    name, title: options.title, layout: 'fullscreen',
    props: options.collectArgs ? {label} : undefined,
    fullscreenArgs: options.collectArgs ? ['label'] : undefined,
    view: defineComponent({
      props: {label: {type: String, default: label}},
      emits: {action: (_label: string, _value: unknown) => true},
      setup(props, {emit}) {
        return () => render(props.label, (name, value) => emit('action', name, value));
      },
    }),
  };
}
